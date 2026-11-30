/* 피꾸 비서실 대시보드 — data/dashboard.json 을 읽어 화면을 그린다. */
(function () {
  "use strict";

  var state = { data: null, category: "all", query: "" };
  var CATEGORY_LABELS = { blog: "블로그", auction: "경매·뉴스", life: "체험단·생활" };

  var el = {
    dateBadge: document.getElementById("date-badge"),
    heroEyebrow: document.getElementById("hero-eyebrow"),
    heroTitle: document.getElementById("hero-title"),
    heroSub: document.getElementById("hero-sub"),
    heroBadges: document.getElementById("hero-badges"),
    summary: document.getElementById("summary"),
    tabs: document.getElementById("tabs"),
    search: document.getElementById("search-input"),
    resultLine: document.getElementById("result-line"),
    feed: document.getElementById("feed"),
    empty: document.getElementById("empty"),
    footerNote: document.getElementById("footer-note"),
    footerUpdated: document.getElementById("footer-updated"),
    modal: document.getElementById("modal"),
    modalClose: document.getElementById("modal-close"),
    modalChips: document.getElementById("modal-chips"),
    modalTitle: document.getElementById("modal-title"),
    modalSummary: document.getElementById("modal-summary"),
    modalBody: document.getElementById("modal-body"),
    toast: document.getElementById("toast")
  };

  /* ── 유틸 ─────────────────────────────────────────── */
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  var toastTimer = null;
  function toast(message) {
    el.toast.textContent = message;
    el.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.classList.remove("show");
    }, 2200);
  }

  function copyText(text, label) {
    if (!text) {
      toast("복사할 내용이 없어요.");
      return;
    }
    function done() { toast(label + " 복사했어요 ✓"); }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) { done(); } else { toast("복사가 막혔어요. 본문을 길게 눌러 선택해 주세요."); }
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }

  function inline(str) {
    return esc(str).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  }

  function formatPost(text) {
    return String(text || "").split(/\n{2,}/).map(function (block) {
      var t = block.trim();
      if (!t) return "";
      if (/^-{3,}$/.test(t)) return '<hr class="hr">';
      if (t.charAt(0) === ">") {
        return '<div class="quote">' + inline(t.replace(/^>\s?/gm, "")) + "</div>";
      }
      return '<p class="pb">' + inline(t).replace(/\n/g, "<br>") + "</p>";
    }).join("");
  }

  function itemById(id) {
    if (!state.data) return null;
    for (var i = 0; i < state.data.items.length; i++) {
      if (state.data.items[i].id === id) return state.data.items[i];
    }
    return null;
  }

  function niceDate(value) {
    if (value && /^\d{4}-\d{2}-\d{2}/.test(value)) {
      var parts = value.slice(0, 10).split("-");
      return parts[1].replace(/^0/, "") + "월 " + parts[2].replace(/^0/, "") + "일";
    }
    return value || "";
  }

  /* ── 헤더 / 히어로 / 요약 ─────────────────────────── */
  function renderHeader() {
    var d = state.data;
    el.dateBadge.textContent = d.today.label || "";
    el.heroEyebrow.textContent = d.today.weekday || "";
    if (d.hero) {
      if (d.hero.title) el.heroTitle.textContent = d.hero.title;
      el.heroSub.textContent = d.hero.subtitle || "";
      el.heroBadges.innerHTML = (d.hero.badges || []).map(function (b) {
        return '<li><span aria-hidden="true">' + esc(b.icon) + "</span>" + esc(b.text) + "</li>";
      }).join("");
    }
    if (d.footer) {
      el.footerNote.textContent = d.footer.note || "";
      el.footerUpdated.textContent = d.footer.updated
        ? "마지막 업데이트 · " + d.footer.updated
        : (d.generated_at ? "마지막 업데이트 · " + d.generated_at : "");
    }
  }

  function renderSummary() {
    var cards = (state.data.summary || []).map(function (c) {
      var value = esc(c.value || "");
      var html = '<article class="sum-card" data-id="' + esc(c.id) + '">' +
        '<div class="sum-top"><div class="sum-icon" aria-hidden="true">' + esc(c.icon || "•") + "</div>" +
        '<div class="sum-label">' + esc(c.label) + "</div></div>" +
        '<div class="sum-value">' + value + "</div>" +
        '<div class="sum-caption">' + esc(c.caption || "") + "</div>";
      if (c.action) {
        html += '<button type="button" class="sum-action" data-action="' + esc(c.action.type) +
          '" data-target="' + esc(c.action.item || c.action.category || "") + '">' +
          esc(c.action.label) + "</button>";
      }
      return html + "</article>";
    });
    el.summary.innerHTML = cards.join("");
  }

  /* ── 탭 ───────────────────────────────────────────── */
  function renderTabs() {
    var cats = state.data.categories || [];
    el.tabs.innerHTML = cats.map(function (c) {
      var selected = c.id === state.category;
      return '<button type="button" class="tab" role="tab" data-cat="' + esc(c.id) + '"' +
        ' aria-selected="' + (selected ? "true" : "false") + '">' +
        esc(c.label) + ' <span class="count">' + (c.count != null ? c.count : "") + "</span></button>";
    }).join("");
  }

  function setCategory(id) {
    state.category = id;
    renderTabs();
    renderFeed();
  }

  /* ── 카드 / 검색 ──────────────────────────────────── */
  function haystack(item) {
    var parts = [item.title, item.summary, item.tag, item.date_label];
    parts = parts.concat(item.chips || []);
    if (item.body) parts.push(item.body);
    if (item.tags && item.tags.list) parts = parts.concat(item.tags.list);
    (item.blocks || []).forEach(function (b) {
      if (b.rows) b.rows.forEach(function (r) { parts.push(r[0] + " " + r[1]); });
      if (b.items) b.items.forEach(function (t) { parts.push(t); });
      if (b.text) parts.push(b.text);
    });
    return parts.join(" ").toLowerCase();
  }

  function visibleItems() {
    var q = state.query.trim().toLowerCase();
    return state.data.items.filter(function (item) {
      if (state.category !== "all" && item.category !== state.category) return false;
      if (!q) return true;
      return haystack(item).indexOf(q) !== -1;
    });
  }

  function renderFeed() {
    var items = visibleItems();
    el.feed.innerHTML = items.map(function (item) {
      var chips = (item.chips || []).map(function (t) {
        return '<span class="chip">' + esc(t) + "</span>";
      }).join("");

      var foot = "";
      if (item.category === "blog") {
        foot = '<div class="card-foot">' +
          '<button type="button" class="mini-btn primary" data-copy="body" data-id="' + esc(item.id) + '">본문 복사</button>' +
          '<button type="button" class="mini-btn" data-copy="tags" data-id="' + esc(item.id) + '">태그 복사</button>' +
          '<span class="card-more">열어보기 →</span></div>';
      } else {
        foot = '<div class="card-foot"><span class="card-more">자세히 보기 →</span></div>';
      }

      return '<article class="card" tabindex="0" role="button" data-category="' + esc(item.category) +
        '" data-id="' + esc(item.id) + '" aria-label="' + esc(item.title) + ' 상세 보기">' +
        '<div class="card-top">' +
          '<div class="card-icon" aria-hidden="true">' + esc(item.icon || "•") + "</div>" +
          '<span class="card-tag">' + esc(item.tag || CATEGORY_LABELS[item.category] || "") + "</span>" +
          '<span class="card-date">' + esc(item.date_label || "") + "</span>" +
        "</div>" +
        '<h3 class="card-title">' + esc(item.title) + "</h3>" +
        '<p class="card-summary">' + esc(item.summary) + "</p>" +
        (chips ? '<div class="card-chips">' + chips + "</div>" : "") +
        foot +
        "</article>";
    }).join("");

    el.empty.hidden = items.length !== 0;
    el.feed.hidden = items.length === 0;

    var q = state.query.trim();
    if (q) {
      el.resultLine.hidden = false;
      el.resultLine.textContent = "‘" + q + "’ 검색 결과 " + items.length + "건";
    } else {
      el.resultLine.hidden = true;
    }
  }

  /* ── 모달 ─────────────────────────────────────────── */
  function blocksToHtml(blocks) {
    return (blocks || []).map(function (b) {
      if (b.type === "kv") {
        var rows = (b.rows || []).map(function (r) {
          return '<div class="kv-row"><div class="kv-k">' + esc(r[0]) + '</div><div class="kv-v">' + esc(r[1]) + "</div></div>";
        }).join("");
        return '<div class="kv-wrap">' + rows + "</div>";
      }
      if (b.type === "list") {
        return '<ul class="block-list">' + (b.items || []).map(function (t) {
          return "<li>" + esc(t) + "</li>";
        }).join("") + "</ul>";
      }
      if (b.type === "note") {
        return '<div class="block-note ' + (b.tone === "warn" ? "warn" : "info") + '">' +
          '<span class="ic" aria-hidden="true">' + (b.tone === "warn" ? "⚠️" : "💡") + "</span>" +
          "<span>" + esc(b.text) + "</span></div>";
      }
      if (b.type === "links") {
        return '<div class="block-links">' + (b.items || []).map(function (l) {
          return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + " ↗</a>";
        }).join("") + "</div>";
      }
      return '<p class="block-p">' + esc(b.text || "") + "</p>";
    }).join("");
  }

  function openModal(id) {
    var item = itemById(id);
    if (!item) return;

    el.modalChips.innerHTML =
      '<span class="chip">' + esc(item.tag || CATEGORY_LABELS[item.category] || "") + "</span>" +
      '<span class="chip">' + esc(niceDate(item.date) || item.date_label || "") + "</span>" +
      (item.chips || []).map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("");
    el.modalTitle.textContent = item.title;
    el.modalSummary.textContent = item.summary || "";

    if (item.category === "blog") {
      var tags = item.tags || {};
      var pills = (tags.list || []).map(function (t) { return '<span class="tag-pill">#' + esc(t) + "</span>"; }).join("");
      el.modalBody.innerHTML =
        '<div class="modal-actions">' +
          '<button type="button" class="mini-btn primary" data-copy="body" data-id="' + esc(item.id) + '">본문 복사</button>' +
          '<button type="button" class="mini-btn" data-copy="tags" data-id="' + esc(item.id) + '">태그 복사 (해시태그형)</button>' +
          '<button type="button" class="mini-btn" data-copy="tags-comma" data-id="' + esc(item.id) + '">태그 복사 (쉼표형)</button>' +
          '<span class="modal-note">네이버 블로그에 그대로 붙여넣으세요</span>' +
        "</div>" +
        '<div class="post-body">' + formatPost(item.body) + "</div>" +
        '<div class="tags-block">' +
          "<h3>검색 태그 15개</h3>" +
          '<div class="tag-pill-row">' + pills + "</div>" +
          '<h3 style="margin-top:14px">복사용 태그</h3>' +
          "<p>" + esc(tags.comma || "") + "</p>" +
          "<h3>해시태그형</h3>" +
          "<p>" + esc(tags.hashtag || "") + "</p>" +
        "</div>";
    } else {
      el.modalBody.innerHTML = blocksToHtml(item.blocks);
    }

    el.modal.hidden = false;
    document.body.classList.add("modal-open");
    el.modal.querySelector(".modal-card").scrollTop = 0;
    el.modalClose.focus({ preventScroll: true });
  }

  function closeModal() {
    el.modal.hidden = true;
    document.body.classList.remove("modal-open");
  }

  /* ── 이벤트 ───────────────────────────────────────── */
  document.addEventListener("click", function (e) {
    if (e.target.id === "modal-close" || e.target.closest("[data-close]")) {
      closeModal();
      return;
    }

    var copyEl = e.target.closest("[data-copy]");
    if (copyEl) {
      e.stopPropagation();
      var item = itemById(copyEl.getAttribute("data-id"));
      if (!item) return;
      var mode = copyEl.getAttribute("data-copy");
      if (mode === "body") copyText(item.body, "본문");
      else if (mode === "tags-comma") copyText(item.tags && item.tags.comma, "태그(쉼표형)");
      else copyText(item.tags && item.tags.hashtag, "태그");
      return;
    }

    var action = e.target.closest(".sum-action");
    if (action) {
      var type = action.getAttribute("data-action");
      var value = action.getAttribute("data-target");
      if (type === "copy_body") {
        var blog = itemById(value);
        if (blog) copyText(blog.body, "오늘 본문");
      } else if (type === "filter") {
        setCategory(value);
        document.querySelector(".toolbar").scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }

    var tab = e.target.closest(".tab");
    if (tab) {
      setCategory(tab.getAttribute("data-cat"));
      return;
    }

    var card = e.target.closest(".card");
    if (card) {
      openModal(card.getAttribute("data-id"));
      return;
    }
  });

  el.feed.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var card = e.target.closest(".card");
    if (!card) return;
    e.preventDefault();
    openModal(card.getAttribute("data-id"));
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !el.modal.hidden) closeModal();
  });

  var searchTimer = null;
  el.search.addEventListener("input", function () {
    clearTimeout(searchTimer);
    var value = el.search.value;
    searchTimer = setTimeout(function () {
      state.query = value;
      renderFeed();
    }, 90);
  });

  /* ── 시작 ─────────────────────────────────────────── */
  fetch("data/dashboard.json", { cache: "no-cache" })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (data) {
      state.data = data;
      renderHeader();
      renderSummary();
      renderTabs();
      renderFeed();
    })
    .catch(function (err) {
      el.dateBadge.textContent = "불러오기 실패";
      el.heroSub.textContent = "data/dashboard.json 을 읽지 못했어요. " + err.message;
      el.feed.innerHTML =
        '<div class="empty"><div class="empty-emoji">🛠️</div><p>데이터를 불러오지 못했습니다.<br>' +
        "웹 서버로 열었는지(예: <code>python3 -m http.server</code>) 확인해 주세요.</p></div>";
      el.empty.hidden = true;
    });
})();

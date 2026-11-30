# 피꾸 비서실 🟢

베코 님의 하루를 한눈에 보는 개인 대시보드입니다.
블로그 원고·경매/부동산 브리핑·체험단/생활 소식을 한 장에 모아 보여줍니다.

- 주소: <https://bekozlife.github.io/Office/>
- 공개 저장소이므로 **이름·연락처·주소·계정 정보·자산 내역은 넣지 않습니다.** 호칭은 `베코 님`만 사용합니다.

## 구조

```
index.html              화면 뼈대 (헤더 · 히어로 · 요약 카드 · 탭 · 검색 · 카드 목록)
assets/css/style.css    밝고 따뜻한 미니멀 카드 UI (모바일·PC 반응형)
assets/js/app.js        data/dashboard.json 을 fetch 해 렌더링
data/dashboard.json     ← 매일 아침 갱신하는 유일한 파일
images/hero-picku.webp 히어로 일러스트 (webp, jpg 폴백)
```

## 매일 아침 갱신하는 법

1. `data/dashboard.json` 만 새 내용으로 고친다. (HTML/CSS/JS 는 건드리지 않아도 된다)
2. `main` 브랜치에 커밋·푸시하면 GitHub Pages가 자동으로 다시 배포한다.

```bash
cd office-repo
# data/dashboard.json 수정 후
git add data/dashboard.json
git commit -m "chore: 12/1 대시보드 갱신"
git push origin main
```

### dashboard.json 스키마

```jsonc
{
  "generated_at": "2026-11-30T21:20:00+09:00",
  "today":  { "date": "2026-11-30", "label": "11월 30일 월요일", "weekday": "MONDAY · 11 / 30" },
  "hero":   { "title": "베코 님, 오늘도 제가 챙겨둘게요", "subtitle": "…",
              "badges": [ { "icon": "🌤️", "text": "울산 동구 5~17°C · 오후 강풍" } ] },
  "summary": [
    { "id": "blog", "icon": "📰", "label": "블로그 포스팅", "value": "3편", "caption": "…",
      "action": { "type": "copy_body", "item": "blog-20261130", "label": "오늘 본문 복사" } }
  ],
  "categories": [ { "id": "all", "label": "전체", "icon": "🗂️", "count": 12 } ],
  "items": [
    {
      "id": "blog-20261130",
      "category": "blog",              // blog | auction | life
      "date": "2026-11-30",
      "date_label": "11/30",
      "icon": "📰",
      "tag": "블로그",
      "title": "글 제목",
      "summary": "카드에 보이는 3줄 요약",
      "chips": ["오늘 글", "1,911자", "해시태그 15개"],
      "body": "블로그 본문 전체 (blog 항목만)",
      "tags": { "hashtag": "#태그 #나열", "comma": "태그, 쉼표, 나열", "list": ["태그"] },
      "blocks": [                      // blog 가 아닌 항목의 상세 내용
        { "type": "kv",    "rows": [["라벨", "값"]] },
        { "type": "list",  "items": ["항목"] },
        { "type": "note",  "tone": "info", "text": "한 줄 메모" },   // tone: info | warn
        { "type": "links", "items": [ { "label": "출처", "url": "https://…" } ] },
        { "type": "p",     "text": "문단" }
      ]
    }
  ],
  "footer": { "note": "공개해도 되는 브리핑 정보만 담았습니다.", "updated": "2026-11-30 21:20 KST" }
}
```

- `summary[].action.type` 은 `copy_body`(지정한 블로그 본문 복사) 또는 `filter`(카테고리 탭 이동)입니다.
- `categories[].count` 는 탭 배지 숫자입니다. 항목을 추가·삭제하면 같이 맞춰 주세요.
- 카드에서 검색은 제목·요약·칩·본문·상세 블록 전체를 대상으로 합니다.

## 로컬에서 보기

```bash
cd office-repo && python3 -m http.server 8000
# 브라우저에서 http://localhost:8000
```

`index.html` 을 파일로 바로 열면 fetch 가 막히므로 로컬 서버로 열어 주세요.

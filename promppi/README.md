# promppi.com — 프롬삐 블로그

| 경로 | 내용 |
|---|---|
| `/` | 랜딩 + 무한 스크롤 목록 + 검색 |
| `/p/<slug>` | 목록 + 우측 분할 패널로 글 열림 |
| `/contact` | 목록 + 우측 분할 패널로 연락처 열림 |

- `public/_data/site.json`: 인스타그램·Shop 주소
- `public/_data/contact.md`: 연락처 내용

## 글 올리기 (이 폴더에서)
1. `public/_data/posts/<slug>.md` 작성 (머리말: num, title, publishAt, tags, cover, excerpt, category, draft)
2. 이미지: `public/assets/posts/<slug>/` — 글 안에서는 `assets/posts/<slug>/파일` 로 씀
3. `node tools/build_index.mjs` → 커밋·푸시 → Cloudflare 자동 배포

- 예약 발행: `publishAt` 을 미래 시각(`+09:00`)으로. 그 시각 전에는 목록·검색·주소 모두 404. 다시 배포할 필요 없음.
- 초안: `draft: true`
- 태그: `tags: [인물, 겨울]` — 누르면 `?tag=` 필터 화면
- 본문의 코드 블록(```)은 '복사' 버튼이 달린 프롬프트 박스로 보임
- 글 화면 순서: 제목·태그 → 프롬프트(코드 블록) → 이미지 → 이용 설명(`**준비물 : …**`은 핑크 배경) → 인스타그램 링크. md에는 이미지를 맨 아래에 둠
- 새 글: 개인 홈 '업로드'에서 유진이 승인하면 D1(`promppi-posts`)·KV(`promppi-media`)로 들어와 정한 시각에 공개된다. 커밋하지 않는다. 번호가 같으면 D1 글을 쓴다
- 번호: `num: 0001` — 목록·글 제목 앞에 표시, 파일 이름도 같은 번호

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
- 영어판: `public/_data/en/<slug>.md` (머리말 num, title, tags, cover, excerpt). 헤더의 한국어/English로 전환하고 주소는 `?lang=en`. 영어판이 없는 글은 영어 목록에 나오지 않는다. 카드 이미지는 `c1~c4.en.jpg`, 이미지 속 글자가 바뀐 결과는 `2.en.jpg`(피그마 '프롬삐 2026 ENG' 페이지)
- 번호: `num: 0001` — 목록·글 제목 앞에 표시, 파일 이름도 같은 번호
- 전·후 이미지: 같은 글 안에서는 가로세로 비율을 똑같이 맞춘다(기본 9:16, 900x1600). 다르면 화면이 자동으로 맞춰 자르거나 흰 여백을 채운다
- 인스타그램 링크: `[인스타그램 원본 보기](주소 "카드1 카드2 카드3 카드4")` — 따옴표 안 이미지 4장이 미리보기 창에 보임(파일은 `c1~c4.jpg`, 400x500)

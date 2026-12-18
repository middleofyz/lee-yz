# lee-yz.com

개인 사이트. 투스노트 도구(`gibillions`, tool.lee-yz.com)와 저장소·Worker가 따로입니다.

| 경로 | 내용 |
|---|---|
| `/` | 포트폴리오 (준비 중) |
| `/promppi/` | 프롬삐 블로그 — 랜딩 + 무한 스크롤 목록 + 검색 |
| `/promppi/p/<slug>` | 목록 + 우측 분할 패널로 글 열림 |
| `/promppi/contact` | 목록 + 우측 분할 패널로 연락처 열림 (`_data/contact.md`) |

## 설정
- `public/promppi/_data/site.json`: 인스타그램 주소
- `public/promppi/_data/contact.md`: 연락처 내용

## 프롬삐 글 올리기
1. `public/promppi/_data/posts/<slug>.md` 작성 (머리말: title, publishAt, tags, cover, excerpt, category, draft)
2. 이미지: `public/promppi/assets/posts/<slug>/` — 글 안에서는 `assets/posts/<slug>/파일` 로 씀
3. `node tools/build_index.mjs` → 커밋·푸시 → Cloudflare 자동 배포

- 예약 발행: `publishAt` 을 미래 시각(`+09:00`)으로. 그 시각 전에는 목록·검색·주소 모두 404. 다시 배포할 필요 없음.
- 초안: `draft: true`
- 태그: `tags: [인물, 겨울]` — 카드·글의 태그를 누르면 `?tag=` 필터 화면
- 본문의 코드 블록(```)은 '복사' 버튼이 달린 프롬프트 박스로 보임

## 나중에 promppi.lee-yz.com 으로 독립
`public/promppi/` 안은 모두 상대 경로라 폴더째 새 저장소의 루트로 옮기면 그대로 동작. `index.html`의 `<base href="/promppi/">`를 `/`로, Worker의 `/promppi` 접두어를 지우고, 이 저장소에는 `/promppi/*` → 새 주소 301 리디렉트를 남기면 기존 링크도 유지됨.

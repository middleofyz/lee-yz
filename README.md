# lee-yz.com

개인 사이트. 투스노트 도구(`gibillions`, tool.lee-yz.com)와 저장소·Worker가 따로입니다.

| 폴더 | 주소 | Worker |
|---|---|---|
| `public/`, `worker/` | lee-yz.com — 포트폴리오 | `lee-yz` |
| `promppi/` | promppi.com — 프롬삐 블로그 (`promppi/README.md`) | `promppi` |

두 사이트는 서로 링크하거나 리디렉트하지 않습니다. main에 푸시하면 각각 자동 배포됩니다.

## lee-yz.com 글 올리기
1. `public/_data/posts/<slug>.md` 작성. 머리말: `kind`, `title`, `publishAt`(필수), `num`, `tags`, `cover`, `excerpt`, `draft`
2. 이미지는 `public/assets/posts/<slug>/`. 글 안에서는 `assets/posts/<slug>/파일`
3. `node tools/build_index.mjs` → 커밋·푸시

| kind | 자리 | 내용 | 썸네일(cover) |
|---|---|---|---|
| `work` | 왼쪽 절반 | 실제 작업 포트폴리오 | 4:5 세로 (1080x1350) |
| `info` | 오른쪽 절반 | 단어 사전 등 정보성 콘텐츠 | 16:9 가로 (1920x1080) |

- 본문은 적은 순서대로 보인다. 이미지는 패널 폭을 채우고, `![](주소 "캡션")` 의 따옴표 안이 캡션
- 예약 발행(`publishAt` 미래 시각)·초안(`draft: true`)은 사이트에서만 숨겨진다. 저장소가 공개라서 비공개 자료는 커밋하지 않는다
- `public/_data/site.json`: `instagram`(주소)·`email`. 비어 있으면 상단 메뉴에 나오지 않는다

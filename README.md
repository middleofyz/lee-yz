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

휴대폰(640px 이하)에서는 두 종류를 섞어 정렬 순서대로 한 줄로 보이고, 위에 고정된 전체·Work·Info로 고른다.

| kind | 자리 | 내용 | 썸네일(cover) |
|---|---|---|---|
| `work` | 왼쪽 절반 | 실제 작업 포트폴리오 | 4:5 세로 (1080x1350) |
| `info` | 오른쪽 절반 | 씰짱백과 등 정보성 콘텐츠 | 16:9 가로 (1920x1080) |

### 정보성 글 템플릿 (씰짱백과 등)
`<slug>.md` 옆에 `<slug>.json`을 두면 패널이 단계 화면이 된다. 예시: `guide-sample.json`

| 키 | 단계 | 내용 |
|---|---|---|
| `start` | 시작 전 퀴즈 | `[{ q, options, answer(0부터), why, page?, 그림?, prompt? }]` |
| `pdf`, `slides` | 씰짱백과 | PDF 파일 이름, 슬라이드 장수. `sh tools/slides.sh <slug> <파일.pdf>`가 둘 다 만든다 |
| `for` | 씰짱백과 | "이런 분들께 추천해요" 3가지. `["…", "…", "…"]` |
| `try` | 실전 익히기 | `[{ type, title?, values? }]`. 없으면 단계가 빠진다 |
| `end` | 마무리 퀴즈 | `start`와 같음 |

- 실전 익히기 `type`: letter(자간·행간·굵기), motion(속도 변화), spacing(여백), responsive(반응형), light(조명), camera(카메라 움직임), metrics(광고 지표). 새 종류는 `public/assets/labs.js`의 LABS에 추가
- 퀴즈 그림: `img`(사진·GIF) / `before`+`after`(사진) / `demo`(실전 익히기 type)+`before`·`after`(그 값). 시작 전 퀴즈에는 꼭 하나를 넣는다
- `prompt`: 빈칸 문제. 빈칸 자리는 `{}`
- `options`: 글자 또는 `{ text, note, values }`. `note`는 오답 해설, `values`는 그 말을 골랐을 때 demo가 보여 줄 결과
- `page`: 해설에 나오는 씰짱백과 PDF 쪽 번호. 누르면 그 슬라이드가 열린다
- 마지막의 추천 콘텐츠 6개는 태그·종류·겹치는 단어로 자동 선정. 다른 글이 없으면 나오지 않는다
- `unlisted: true`: 목록에는 없고 `/p/<slug>` 주소로만 열린다. 공개 전 확인용

### 씰짱백과 단어 모음 (/words)
- 맨 위 검정 종이 '종합'에 모든 단어, 그 아래 분류 11개가 종이 한 장씩. 검색 결과는 종합에 나온다. 공개된 편의 단어만 나오고, 예약 발행한 편은 그 시각에 저절로 더해진다. 단어가 하나도 없으면 홈에 링크가 나오지 않는다
- 편을 올릴 때 글과 함께 `public/_data/posts/<slug>.words.json`을 만든다(비공개 저장소 `yz-private`에서 `python3 tools/dict_db.py export 편명 <경로>`). 글 머리말의 `cover`가 썸네일이 된다. 그다음 `build_index.mjs`
- 저장소가 공개라서 **아직 올릴 계획이 없는 편의 단어 파일은 커밋하지 않는다.** 전체 미리보기는 개인 홈 https://me.lee-yz.com/words/ (이 저장소의 `assets/words.js`·`words.css`를 그대로 불러 쓴다)
- 분류 순서와 종이 색은 `public/assets/words.js`의 `CATS`. 개인 홈 `data/dict/cats.tsv`와 이름을 똑같이 맞춘다

- 본문은 적은 순서대로 보인다. 이미지는 패널 폭을 채우고, `![](주소 "캡션")` 의 따옴표 안이 캡션
- 예약 발행(`publishAt` 미래 시각)·초안(`draft: true`)은 사이트에서만 숨겨진다. 저장소가 공개라서 비공개 자료는 커밋하지 않는다
- 홈 제목 모션: `public/assets/crew.js`(순서·시간), 색은 `style.css`의 `--ix-*`, 그림은 `assets/crew/crew.webp`(14칸×4줄, 한 칸 162×180px: 빨강·파랑·노랑·흰 모자)
- 홈 바닥 미니어처: 벽 타기(climb), 블록 밀기(haul), 화면 끝 수리(fixEdge). 끌다가 놓으면 `BACK`의 다섯 가지(arc·roll·glide·fall·crane) 중 하나로 돌아간다
- 가벼운 모션: `public/assets/crew-lite.js`. 썸네일에 인덱스 꽂기, 퀴즈 팻말, 사다리 타고 내려가며 화면 튕기기(다음 단계 유도), `/words` 산책, 404. 필요한 순간에만 불러오고 transform·opacity만 움직인다. 새 모션도 이 방식으로 더한다
- 미리보기: https://lee-yz.com/?preview=1 에서는 `unlisted` 글까지 목록에 나온다(검색에는 안 잡힘). `work-sample-*`·`guide-sample*`는 가상 예시라서 실제 글을 올리면 지운다
- 썸네일은 webp로 만든다. work 800×1000, info 960×540
- 색: 아래 '색상'의 팔레트만 쓴다
- `public/_data/site.json`: `instagram`(주소)·`email`. 비어 있으면 상단 메뉴에 나오지 않는다

## 색상
lee-yz.com의 화면·모션·그림은 `public/assets/style.css` 맨 위의 팔레트 변수로 만든다. 새 색 코드를 직접 적지 않는다. promppi.com에는 쓰지 않는다.

| 색 | 기본 | `-soft` 연한 바탕 | `-text` 밝은 바탕 위 글자 | `-light` 검정 바탕 위 글자 | 채움 위 글자 |
|---|---|---|---|---|---|
| `--yellow` | `#E6FF2A` | `#F8FFC4` | `#5E6B00` | `#F0FF85` | 검정 |
| `--red` | `#FF3D1F` | `#FFEBE7` | `#CF2A0E` | `#FFA392` | 흰색(큰 글자만), 작은 글자는 검정 |
| `--blue` | `#2340FF` | `#E9ECFF` | `#1F38E0` | `#AAB5FF` | 흰색 |
| `--green` | `#00D66B` | `#DDFBEA` | `#007D3E` | `#8FF0BD` | 검정 |
| `--orange` | `#FF7A1A` | `#FFEEDF` | `#C24400` | `#FFC79E` | 검정 |
| `--purple` | `#8B3DFF` | `#F1E8FF` | `#7426F0` | `#D2B5FF` | 흰색 |
| `--gray` | `#8C94A3` | `#F0F2F5` | `#4E5968` | `#C9CED6` | 검정 |

- 기본은 검정·흰색이고, 대표색은 노랑·빨강·파랑이다. 나머지는 종류를 나눠야 할 때 더한다
- 퀴즈 정답은 주황, 오답은 빨강. 다른 뜻으로 섞어 쓰지 않는다
- 씰짱백과 PDF·피그마는 이 팔레트가 아니라 원래의 파스텔톤을 쓴다

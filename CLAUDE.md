# CLAUDE.md — 수 도배장판전문매장 프로젝트 작업 규칙

Claude Code / Claude 프로젝트가 이 저장소에서 작업할 때 지키는 규칙입니다.

## 프로젝트 한 줄 요약
이천 증포동 **수 도배장판전문매장**(카카오맵 등록명 '수인테리어')의 홈페이지(GitHub Pages)와
네이버 플레이스·파워링크 마케팅 자료를 관리한다. 사장님은 개발자가 아니므로 설명은 쉬운 한국어로.

## 꼭 지킬 것
- **GitHub는 `SOOYOUNGD` 조직만 사용한다.** 개인 계정 저장소에 만들거나 올리지 않는다.
- **가짜 후기·가짜 시공 사례를 만들지 않는다.** `config.js`의 `reviews`, `portfolio`에는 사장님이 준 실제 자료만 넣는다.
- 확인되지 않은 사실(영업시간, 주차, 보증 기간, 가격, 취급 브랜드)은 `docs/00_매장_기본정보.md`의
  "확인 필요" 표를 먼저 보고, 확정 전이면 단정적으로 쓰지 않는다.
- 사실 정보는 `docs/00_매장_기본정보.md` → `assets/js/config.js` → `index.html` 순으로 일치시킨다.
  (전화번호·주소는 SEO를 위해 `index.html`에도 직접 적혀 있으니 바꿀 때 함께 바꾼다.)
- 디자인은 `docs/01_브랜드_디자인_가이드.md`를 따른다. 흰색·아이보리 톤, 과한 색 금지.
- 작업이 끝나면 `docs/작업로그.md`에 날짜와 함께 한 줄 이상 기록한다.

## 자주 하는 작업
- 연락처·카카오톡·톡톡·영업시간 변경 → `assets/js/config.js`
- 시공 사례 추가 → 사진을 `assets/img/portfolio/`에 넣고 `config.js`의 `portfolio`에 항목 추가
- 샘플북(책 넘김) 추가 → 이미지를 `assets/img/samplebooks/`에 넣고 `config.js`의 `sampleBooks`에 추가.
  브랜드 카탈로그는 **브랜드 허락받은 자료만**. 허락이 없으면 `catalogUrl`(공식 전자 카탈로그 링크)만 넣는다.
- 네이버 플레이스 글·소식 작성 → `docs/02_네이버_플레이스_원고.md`의 톤과 템플릿을 따른다
- 파워링크 문구·키워드 → `docs/03_네이버_검색광고_파워링크.md`

## 기술 메모
- 빌드 도구 없음. 순수 HTML/CSS/JS. `python -m http.server 8080`으로 미리보기.
- 지도: `config.naverMapClientId`가 있으면 네이버 지도(NCP Maps, `ncpKeyId`), 인증 실패 시 카카오맵 약도로 자동 대체.
  NCP 콘솔의 Web 서비스 URL에 `https://soodobae.com`(+ 예전 주소 `https://sooyoungd.github.io`, 테스트용 `http://localhost:8080`)이 등록돼 있어야 한다.
- 도메인: `soodobae.com` (가비아, 2026-12-02 구매, 만료 2027-12-02). 저장소 루트의 `CNAME` 파일을 지우면 연결이 끊긴다.
- 견적 폼은 서버가 없다. `formEndpoint`가 비어 있으면 카카오톡/톡톡/문자로 내용을 넘기고,
  값이 있으면 그 주소로 JSON POST(Formspree 호환).
- Claude의 브라우저 도구는 naver.com 도메인 접근이 막혀 있다. 네이버 화면 작업은 사장님이 직접 하고,
  Claude는 붙여넣을 원고와 순서를 준비한다.

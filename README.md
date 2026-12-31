# 윤정현의 웹 포트폴리오

[웹사이트 바로가기](https://lllzidlll.github.io/codyssey-portfolio/)

## 1. 프로젝트 소개

HTML·CSS·JavaScript로 구현한 학습 포트폴리오입니다. 외부 프레임워크와 라이브러리를 사용하지 않습니다. GitHub 공개 계정은 `lllzidlll`로 설정했습니다. 프로필 이미지는 직접 작성한 SVG 이니셜 일러스트입니다.

## 2. 개발 환경

- Windows, Chrome
- HTML5, CSS, JavaScript(ES6 이상)
- GitHub REST API, GitHub Pages
- Node.js는 자동 테스트에서만 사용합니다.

## 3. 실행 방법

VS Code에서 이 폴더를 열고 Live Server 확장으로 `index.html`을 실행합니다. Python이 설치되어 있으면 이 폴더에서 아래 명령도 사용할 수 있습니다.

```sh
python -m http.server 8000
```

브라우저에서 `http://localhost:8000`을 엽니다. 별도 빌드나 패키지 설치가 필요하지 않습니다. API 호출을 확인할 때 인터넷 연결이 필요합니다.

## 4. 파일 구조

| 경로 | 역할 |
| --- | --- |
| index.html | 시맨틱 구조, Hero·About·Skills·Projects·Contact·Footer |
| css/style.css | 모바일 우선 스타일, Flexbox, Grid, 다크 모드, 애니메이션 |
| js/config.js | GitHub 계정 설정 |
| js/app.js | 이벤트·상태·렌더링, API 연동, 폼 검증 |
| images/ | 자체 제작 SVG 프로필과 파비콘 |
| tests/behavior.cjs | DOM 어댑터를 통한 상태 전환 검증 |
| docs/test-results.txt | 자동 검증 실행 출력 |

## 5. 구현 내용

- 햄버거 메뉴 열기·닫기, 링크 선택·Escape로 닫기, ARIA 상태 갱신
- 부드러운 스크롤, 300px 이상에서 맨 위 버튼 표시
- 60px 이상에서 내비게이션 배경 변경
- 다크 모드 토글과 `localStorage` 저장, 최초 접속 시 시스템 테마 감지
- Intersection Observer `threshold: 0.2`를 이용한 스크롤 애니메이션
- Hero 타이핑 효과, 모션 감소 설정 시 타이핑·애니메이션 생략
- GitHub API의 로딩·성공·오류·빈 목록·재시도와 언어 필터
- 페이지당 100개씩 공개 저장소 수집, 요청 12초 시간 제한
- 이름·이메일·메시지 필수값과 이메일 검증, 인접 오류 메시지와 성공 메시지
- API 텍스트 이스케이프와 GitHub HTTPS 링크 검증

문의 폼은 입력 검증을 연습하기 위한 기능입니다. 입력 내용은 실제 이메일로 전송하거나 저장하지 않습니다. Formspree·EmailJS가 연결되지 않아 보너스 전체 완료 조건에는 해당하지 않습니다.

모바일 우선으로 작성했고 768px·1024px에서 레이아웃을 변경합니다. 내비게이션은 Flexbox, 프로젝트 카드는 `auto-fit`과 `minmax`를 사용한 Grid입니다. 전체 색상과 간격은 CSS 변수로 관리합니다.

## 6. GitHub 데이터와 예외 처리

`https://api.github.com/users/lllzidlll/repos`에서 공개 저장소를 읽습니다. 인증과 API 키가 필요하지 않습니다. GitHub 요청 제한으로 403·429 응답이 오면 안내 메시지를 표시합니다. 비공개 저장소는 표시되지 않습니다. 계정은 `js/config.js`에서 설정합니다.

테마 저장이 차단되어도 현재 페이지에서 테마 전환은 사용할 수 있습니다. GitHub 데이터는 새 로딩 때 새로 요청합니다.

## 7. 설계 설명

### HTML과 CSS

메뉴는 nav, 본문은 main, 주제별 내용은 section으로 구분했습니다. 저장소 카드는 독립적으로 읽을 수 있도록 article로 표시했습니다. 한 방향으로 정렬하는 메뉴에는 Flexbox를, 행과 열이 함께 바뀌는 카드에는 Grid를 사용했습니다.

### 이벤트에 따른 상태와 화면 변화

1. 테마 click → `state.theme` 변경 → `renderTheme()` → `data-theme`·ARIA 갱신 → 로컬 저장
2. API 요청 → `state.projectStatus` 변경 → `renderProjects()` → 스피너·카드·오류·빈 상태 표시
3. 폼 input/submit → `validateField()` → `aria-invalid`와 오류·성공 메시지 갱신
4. 언어 필터 click → `state.language` 변경 → `filter()` → 카드 다시 렌더링

`querySelector`와 `querySelectorAll`로 요소를 고르고 `addEventListener`로 이벤트를 연결합니다. 화살표 함수와 구조분해 할당을 사용하며 `map`으로 카드 HTML 생성, `filter`로 언어 선택, `forEach`로 이벤트 연결을 처리합니다. `fetch`·`async/await`·`try/catch`가 API 요청과 오류 처리를 담당합니다. 문의 폼은 `preventDefault()`로 기본 제출을 막습니다.

## 8. 배포와 실행 화면

- [웹사이트 열기](https://lllzidlll.github.io/codyssey-portfolio/)
- [GitHub 저장소](https://github.com/lllzidlll/codyssey-portfolio)

GitHub Pages에서 `main` 브랜치의 루트 디렉터리를 사용합니다. 아래는 로컬 Chrome에서 촬영한 화면입니다.

| 데스크톱 | 모바일 | 다크 모드 |
| --- | --- | --- |
| ![데스크톱](docs/desktop.jpg) | ![모바일](docs/mobile.jpg) | ![다크 모드](docs/dark.jpg) |

## 9. 테스트 결과

```sh
node --check js/app.js
node tests/behavior.cjs
```

자동 검사에서는 DOM 모형과 가상 API 응답으로 빈 목록, 403 응답 후 재시도 등 8개 검증 묶음을 확인했습니다. [실행 결과](docs/test-results.txt)

로컬 Chrome에서 390px, 768px, 1280px 너비를 확인했습니다. 배포 전 GitHub에서 실제 공개 저장소 3개를 읽었고 Python 필터를 선택하면 2개가 표시됐습니다. 공개 저장소가 추가되면 페이지를 다시 열 때 카드 수가 바뀝니다. 모바일 메뉴, 테마 저장, 맨 위로 이동, 빈 폼·이메일 형식·정상 입력 안내를 확인했습니다.

## 10. 제작 기록

AI의 도움을 받아 코드와 테스트를 작성했습니다. 실제 문의 메일은 발송하지 않습니다.

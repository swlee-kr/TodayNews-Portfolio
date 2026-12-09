# TodayNews — AI 뉴스 요약·주가 예측 플랫폼

연합뉴스 RSS 기사 수집, Perplexity 기반 뉴스 요약, 외부 API를 이용한 주가 예측, JWT 인증 자유게시판을 한 화면에 구성한 풀스택 프로젝트입니다.

![TodayNews 메인 화면](docs/screenshots/main.png)

## 프로젝트 핵심

- 카테고리별 뉴스 조회와 검색
- RSS 기사 원문 수집 및 중복 기사 필터링
- Perplexity API를 이용한 기사 요약과 관련 종목 정보 제공
- 종목명 기반 주가 예측 결과 조회
- JWT 인증 기반 회원가입과 로그인
- 게시글·댓글 작성, 조회, 삭제와 작성자 권한 확인

## 아키텍처

```mermaid
flowchart LR
    U[사용자] --> V[Vue 3]
    V --> S[Spring Boot REST API]
    S --> M[(MariaDB)]
    S --> R[연합뉴스 RSS]
    S --> P[Perplexity API]
    V --> H[Highbuff 주가 예측 API]
```

## 기술 스택

| 영역 | 기술 |
|---|---|
| Frontend | Vue 3, Vue Router, Pinia, Axios, CSS 디자인 토큰(Pretendard) |
| Backend | Java 17, Spring Boot 3.2, Spring Security, Spring Data JPA |
| Database | MariaDB |
| Authentication | JWT, BCrypt |
| External data | 연합뉴스 RSS, Perplexity API, Highbuff API |

## 주요 화면

### 로그인과 회원가입

| 로그인 | 회원가입 |
|---|---|
| <img src="docs/screenshots/login.png" width="360" alt="로그인 화면"> | <img src="docs/screenshots/register.png" width="360" alt="회원가입 화면"> |

이름과 이메일 중복을 확인하고 비밀번호는 BCrypt로 해시한 뒤 저장합니다. 로그인 성공 시 서버가 JWT를 발급하고 프론트엔드는 인증이 필요한 요청의 `Authorization` 헤더에 토큰을 전달합니다.

### AI 주가 예측

![AI 주가 예측](docs/screenshots/stock-prediction.png)

상단 바의 버튼으로 어느 화면에서든 열 수 있습니다. 종목명을 입력하거나 자주 찾는 종목을 누르면 Highbuff API에 요청하고, 이미지 URL로 반환된 예측 그래프를 표시합니다. 외부 API가 실패하면 원인과 다시 시도 버튼을 보여주고, 투자 결과를 보장하지 않는 참고 정보임을 모달 하단에 명시했습니다.

### AI 카드뉴스

![카드뉴스 목록](docs/screenshots/card-news.png)

정치, 경제, 마켓, 산업, 세계 카테고리별로 뉴스를 조회합니다. 탭마다 기사 수를 표시하고, 가장 최근 기사를 대표 기사로 크게 배치하며, 카드에서 AI 요약 첫 문장을 미리 보여줍니다. 카테고리와 검색어는 URL 쿼리(`?cat=마켓&q=환율`)에 남습니다. 백엔드는 RSS 원문을 수집하고 링크 기준으로 중복을 확인한 뒤 Perplexity API의 분석 결과를 MariaDB에 저장합니다.

![카드뉴스 상세](docs/screenshots/card-news-detail.png)

상세 모달은 요약문의 `[핵심 요약]`, `[시장 영향]`, `[관련 종목]` 같은 소제목을 기준으로 단락을 나눠 보여주고, 원문 기사 링크를 함께 제공합니다. 뉴스 수집 스케줄은 API 사용량을 제어하기 위해 소스에서 기본 비활성화되어 있으며, `NewsScheduler`의 `@Scheduled` 설정을 활성화해 주기 실행할 수 있습니다.

### 자유게시판

![자유게시판](docs/screenshots/board.png)

![게시글 작성](docs/screenshots/post-write.png)

게시글과 댓글의 생성·조회·삭제를 지원합니다. 목록에서는 제목·내용·작성자 검색, 최신순/오래된순 정렬, 페이지 이동을 제공하고 검색 조건은 URL에 남겨 새로고침해도 유지됩니다. 옆에는 오늘의 헤드라인을 띄워 게시판에서도 AI 요약을 바로 열어볼 수 있습니다. 삭제 요청에서는 JWT의 이메일과 작성자 정보를 비교해 본인이 작성한 데이터만 삭제하도록 제한합니다.

![게시글 상세 및 댓글](docs/screenshots/post-detail.png)

## UI/UX 리디자인

처음 버전은 스톡 사진 배너와 그라데이션 카드 위주라 기사 제목만 보이고 요약 내용은 팝업을 열어야 확인할 수 있었습니다. 경제 뉴스를 빠르게 훑는 서비스라는 점에 맞춰 화면 구조와 디자인 시스템을 다시 만들었습니다.

| 이전 | 이후 |
|---|---|
| <img src="docs/screenshots/before-main.png" width="420" alt="리디자인 이전 메인 화면"> | <img src="docs/screenshots/main.png" width="420" alt="리디자인 이후 메인 화면"> |

**디자인 시스템**

- 색·간격·반경·그림자를 `assets/index.css`의 CSS 변수로 모으고 버튼, 입력창, 카드, 모달 스타일을 공통 클래스로 통일했습니다.
- 본문은 한글 가독성이 좋은 Pretendard를 쓰고, 숫자는 `tabular-nums`로 자릿수를 맞췄습니다.
- 등락 색은 국내 증시 관례대로 상승 빨강, 하락 파랑을 기준으로 잡았습니다.
- 아이콘은 이모지 대신 Lucide SVG를 `AppIcon` 컴포넌트로 감싸 사용합니다.

**사용성**

- 로딩 중에는 스켈레톤 카드를, 실패하면 다시 시도 버튼을, 결과가 없으면 안내 문구를 보여줍니다.
- 로그인·회원가입·글쓰기의 오류를 `alert()` 대신 입력란 바로 아래에 표시합니다.
- 작성 중인 글이 있으면 페이지를 떠나기 전에 확인합니다.
- 뉴스 필터와 게시판 검색·정렬·페이지는 URL에 남아 새로고침이나 공유 후에도 같은 화면이 열립니다.

**접근성**

- 본문 바로가기 링크, 키보드 포커스 표시, 모달 안 포커스 순환과 Esc 닫기를 지원합니다.
- 모든 입력란에 보이는 라벨을 두고, 아이콘 버튼에는 `aria-label`을 붙였습니다.
- 버튼과 링크는 터치하기 쉽도록 높이 40~44px 이상으로 맞추고, `prefers-reduced-motion` 설정 시 애니메이션을 끕니다.

**함께 고친 버그**

- 주가 예측 모달이 열리지 않던 문제: `mounted()` 안에서 `provide()`를 호출해 주입이 되지 않았습니다. 모달 상태를 Pinia `ui` 스토어로 옮겼습니다.
- 상세 팝업 스타일이 적용되지 않던 문제: SweetAlert가 `body`에 붙는데 스타일은 `scoped`로 걸려 있었습니다. Vue 모달 컴포넌트로 교체했습니다.
- 로그아웃 상태로 게시글 상세에 들어가면 `authStore.user.name` 접근에서 오류가 나던 문제를 수정했습니다.

## 프로젝트 구조

```text
TodayNews/
├── frontend/                 # Vue 3 사용자 화면
│   └── src/
│       ├── assets/index.css  # 디자인 토큰과 공통 스타일
│       ├── components/       # 헤더, 뉴스 목록·상세, 주가 예측, 아이콘
│       ├── views/            # 인증·게시판 화면
│       ├── stores/           # Pinia 인증·UI 상태
│       ├── utils/            # 요약 파싱, 날짜 포맷, 포커스 트랩
│       └── router/           # 화면 경로와 인증 가드
├── backend/                  # Spring Boot REST API
│   └── src/main/java/finalproject/springbackend/backend/
│       ├── controller/
│       ├── service/
│       ├── repository/
│       ├── entity/
│       ├── dto/
│       └── security/
└── docs/screenshots/              # 포트폴리오 원본 화면
```

## 실행 준비

### 1. MariaDB

```sql
CREATE DATABASE cardnews_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

### 2. 환경변수

`backend/.env.example`을 참고해 DB 비밀번호, JWT 서명 키, Perplexity API 키를 환경변수로 설정합니다. 실제 키와 비밀번호는 저장소에 포함하지 않았습니다.

프론트엔드는 기본적으로 `/api` 요청을 `http://localhost:8000`으로 프록시합니다. 다른 주소를 사용할 때는 `frontend/.env.example`을 복사해 값을 수정합니다.

### 3. 백엔드 실행

```bash
cd backend
export DB_PASSWORD='your-db-password'
export JWT_SECRET='your-base64-encoded-secret'
export PERPLEXITY_API_KEY='your-api-key'
./gradlew bootRun
```

### 4. 프론트엔드 실행

```bash
cd frontend
cp .env.example .env
npm install
npm run serve
```

기본 주소는 프론트엔드 `http://localhost:8080`, 백엔드 `http://localhost:8000`입니다.

## API

| Method | Endpoint | 기능 |
|---|---|---|
| `POST` | `/api/auth/register` | 회원가입 |
| `POST` | `/api/auth/login` | 로그인과 JWT 발급 |
| `GET` | `/api/auth/me` | 로그인 사용자 조회 |
| `GET` | `/api/news` | 카드뉴스 목록 조회 |
| `GET` | `/api/posts` | 게시글 목록 조회 |
| `POST` | `/api/posts` | 게시글 작성 |
| `GET` | `/api/posts/{id}` | 게시글 상세 조회 |
| `DELETE` | `/api/posts/{id}` | 작성자 게시글 삭제 |
| `GET` | `/api/posts/{id}/comments` | 댓글 조회 |
| `POST` | `/api/posts/{id}/comments` | 댓글 작성 |
| `DELETE` | `/api/posts/{id}/comments/{commentId}` | 작성자 댓글 삭제 |

## 보안과 저장소 관리

- DB 비밀번호, JWT 서명 키, 외부 API 키는 환경변수로 분리했습니다.
- `.env`, 빌드 결과, 의존성 폴더, IDE 설정은 Git에서 제외합니다.
- 포트폴리오 화면에는 시연용 데이터만 사용했습니다.



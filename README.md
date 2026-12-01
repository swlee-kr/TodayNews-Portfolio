# TodayNews — AI 뉴스 요약·주가 예측 플랫폼

연합뉴스 RSS 기사 수집, Perplexity 기반 뉴스 요약, 외부 API를 이용한 주가 예측, JWT 인증 자유게시판을 한 화면에 구성한 풀스택 프로젝트입니다.

![TodayNews 메인 화면](docs/images/main.png)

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
| Frontend | Vue 3, Vue Router, Pinia, Axios, Tailwind CSS |
| Backend | Java 17, Spring Boot 3.2, Spring Security, Spring Data JPA |
| Database | MariaDB |
| Authentication | JWT, BCrypt |
| External data | 연합뉴스 RSS, Perplexity API, Highbuff API |

## 주요 화면

### 로그인과 회원가입

| 로그인 | 회원가입 |
|---|---|
| <img src="docs/images/login.png" width="360" alt="로그인 화면"> | <img src="docs/images/register.png" width="360" alt="회원가입 화면"> |

이름과 이메일 중복을 확인하고 비밀번호는 BCrypt로 해시한 뒤 저장합니다. 로그인 성공 시 서버가 JWT를 발급하고 프론트엔드는 인증이 필요한 요청의 `Authorization` 헤더에 토큰을 전달합니다.

### AI 주가 예측

![AI 주가 예측](docs/images/stock-prediction.png)

종목명을 입력하면 Highbuff API에 요청하고 이미지 URL로 반환된 예측 그래프를 화면에 표시합니다. 투자 결과를 보장하지 않는 참고 정보임을 UI에 명시했습니다.

### AI 카드뉴스

![카드뉴스 목록](docs/images/card-news.png)

정치, 경제, 마켓, 산업, 세계 카테고리별로 뉴스를 조회합니다. 백엔드는 RSS 원문을 수집하고 링크 기준으로 중복을 확인한 뒤 Perplexity API의 분석 결과를 MariaDB에 저장합니다.

![카드뉴스 상세](docs/images/card-news-detail.png)

요약된 기사 내용과 원문 기사 링크를 팝업에서 함께 제공합니다. 뉴스 수집 스케줄은 API 사용량을 제어하기 위해 소스에서 기본 비활성화되어 있으며, `NewsScheduler`의 `@Scheduled` 설정을 활성화해 주기 실행할 수 있습니다.

### 자유게시판

![자유게시판](docs/images/board.png)

![게시글 작성](docs/images/post-write.png)

게시글과 댓글의 생성·조회·삭제를 지원합니다. 삭제 요청에서는 JWT의 이메일과 작성자 정보를 비교해 본인이 작성한 데이터만 삭제하도록 제한합니다.

![게시글 상세 및 댓글](docs/images/post-detail.png)

## 프로젝트 구조

```text
TodayNews/
├── frontend/                 # Vue 3 사용자 화면
│   └── src/
│       ├── components/       # 뉴스·주가 예측 UI
│       ├── views/            # 인증·게시판 화면
│       ├── stores/           # Pinia 인증 상태
│       └── router/           # 화면 경로와 인증 가드
├── backend/                  # Spring Boot REST API
│   └── src/main/java/finalproject/springbackend/backend/
│       ├── controller/
│       ├── service/
│       ├── repository/
│       ├── entity/
│       ├── dto/
│       └── security/
└── docs/images/              # 포트폴리오 원본 화면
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

## 한계와 개선 방향

- 외부 API 상태와 거래 가능 시간에 따라 주가 예측 기능이 제한될 수 있습니다.
- 뉴스 스케줄러의 실행 주기와 API 호출 실패 재시도 정책을 운영 환경에 맞게 설정해야 합니다.
- JWT를 브라우저 저장소에 보관하는 현재 방식은 포트폴리오 구현이며, 운영 환경에서는 보안 쿠키와 토큰 갱신 정책을 적용해야 합니다.

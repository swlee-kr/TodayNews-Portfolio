# TodayNews — AI 뉴스 요약·주가 예측 플랫폼

연합뉴스 RSS 기사 수집, Perplexity 기반 뉴스 요약, 외부 API를 이용한 주가 예측, JWT 인증 자유게시판을 한 화면에 구성하고, 관리자 페이지와 Prometheus·Grafana 모니터링까지 갖춘 풀스택 프로젝트입니다. 시연 규모를 넘어 부하를 걸어 병목을 찾고, 보안 점검으로 찾은 취약점을 고쳐 실제 공격 요청으로 검증했습니다.

![TodayNews 메인 화면](docs/screenshots/main.png)

## 프로젝트 핵심

- 카테고리별 뉴스 조회와 검색
- RSS 기사 원문 수집 및 중복 기사 필터링
- Perplexity API를 이용한 기사 요약과 관련 종목 정보 제공
- 종목명 기반 주가 예측 결과 조회
- 뉴스와 게시판은 로그인 없이 열람, 글쓰기·댓글·관리자만 로그인 필요
- HttpOnly 쿠키 JWT 로그인과 회원가입, 로그인 시도 제한(Redis 공유)
- 게시글·댓글 작성, 조회, 삭제와 작성자 권한 확인
- 관리자 페이지: 운영 지표, 회원 권한 관리, 게시글·뉴스 삭제, 뉴스 수집 실행
- Prometheus·Grafana로 API 요청량, 응답 시간, 오류율, 서비스 지표, JVM 상태 모니터링
- Grafana 지표로 병목을 찾아 개선하고 인덱스를 다듬음: 같은 부하에서 처리량 약 46배, 뉴스 목록 p95 1,092ms → 19ms
- 외부 API 시간 제한과 재시도 정책: 일시적인 실패(429·5xx·연결 실패)만 간격을 늘려 다시 보내고 응답이 없으면 끊음
- OWASP 기준 보안 점검: 작성자 위조 취약점 수정, 토큰 탈취·CSRF·무차별 대입 방어, 알려진 취약점 0건
- React + TypeScript 프론트엔드: 백엔드 응답과 맞춘 타입, 로그인 확인 라우팅, 관리자 표 탭 전환 1.7초 → 0.06초

## 아키텍처

```mermaid
flowchart LR
    U[사용자] --> V[React + TypeScript]
    V -->|/api · HttpOnly 쿠키| NX[Nginx]
    NX --> S[Spring Boot REST API]
    S --> M[(MariaDB)]
    S -.-> RD[(Redis<br/>로그인 실패 기록)]
    S --> R[연합뉴스 RSS]
    S --> P[Perplexity API]
    V --> H[Highbuff 주가 예측 API]
    S -. /actuator/prometheus .-> PR[Prometheus]
    PR --> G[Grafana]
```

## 기술 스택

| 영역 | 기술 |
|---|---|
| Frontend | React 19, TypeScript(strict), Vite, React Router 7, Axios, CSS Modules + 디자인 토큰(Pretendard) |
| Backend | Java 17, Spring Boot 3.5, Spring Security, Spring Data JPA |
| Database | MariaDB |
| Authentication | JWT(HttpOnly · SameSite 쿠키), BCrypt, Bean Validation |
| External data | 연합뉴스 RSS, Perplexity API, Highbuff API |
| Monitoring | Spring Boot Actuator, Micrometer, Prometheus, Grafana (Docker Compose) |
| Infra (배포 예시) | Nginx(리버스 프록시·보안 헤더), Redis(로그인 제한 공유) |

## 주요 화면

### 로그인과 회원가입

| 로그인 | 회원가입 |
|---|---|
| <img src="docs/screenshots/login.png" width="360" alt="로그인 화면"> | <img src="docs/screenshots/register.png" width="360" alt="회원가입 화면"> |

이름과 이메일 중복을 확인하고 비밀번호는 BCrypt로 해시한 뒤 저장합니다. 로그인 성공 시 서버가 JWT를 HttpOnly 쿠키로 내려보내고, 브라우저가 이후 API 요청에 자동으로 실어 보냅니다. 페이지의 스크립트는 토큰을 읽을 수 없어 XSS가 생겨도 토큰을 훔쳐 갈 수 없습니다. 같은 IP에서 15분에 10번 로그인에 실패하면 잠시 로그인을 막습니다. 뉴스와 게시판은 로그인 없이 볼 수 있고, 글쓰기·댓글처럼 로그인이 필요한 곳에서 로그인하면 원래 보던 화면으로 돌아갑니다(`/login?next=…`, 다른 사이트 주소는 받지 않음).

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

게시글과 댓글의 생성·조회·삭제를 지원합니다. 목록에서는 제목·내용·작성자 검색, 최신순/오래된순 정렬, 페이지 이동을 제공하고 검색 조건은 URL에 남겨 새로고침해도 유지됩니다. 옆에는 오늘의 헤드라인을 띄워 게시판에서도 AI 요약을 바로 열어볼 수 있습니다. 삭제 요청에서는 로그인 토큰의 이메일과 작성자 정보를 비교해 본인이 작성한 데이터만 삭제하도록 제한합니다.

![게시글 상세 및 댓글](docs/screenshots/post-detail.png)

### 관리자 페이지

![관리자 개요](docs/screenshots/admin-overview.png)

`ADMIN` 권한 계정에만 상단 메뉴에 `관리자`가 보입니다. 개요 탭에서 회원·게시글·댓글·뉴스 수, 최근 7일 가입과 게시글 추이, 카테고리별 뉴스 수를 보고, 뉴스 수집을 바로 실행할 수 있습니다. 수집은 백그라운드에서 한 번에 하나만 돌고, 화면이 5초마다 진행 상태를 확인합니다.

![관리자 회원 관리](docs/screenshots/admin-users.png)

회원 탭에서는 회원별 게시글·댓글 수를 보고 관리자 권한을 지정하거나 해제합니다. 자기 자신의 권한은 해제할 수 없어 관리자가 모두 사라지는 상황을 막았습니다.

| 게시글 관리 | 뉴스 관리 |
|---|---|
| ![관리자 게시글 관리](docs/screenshots/admin-posts.png) | ![관리자 뉴스 관리](docs/screenshots/admin-news.png) |

게시글 탭은 글과 댓글을 함께 지우고, 뉴스 탭은 AI 요약이 없는 기사만 골라볼 수 있습니다. 지우거나 권한을 바꾸는 작업은 모두 확인 창을 거칩니다.

권한 검사는 서버가 맡습니다. JWT 필터가 토큰의 사용자를 `ROLE_ADMIN`/`ROLE_USER`로 등록하고, Spring Security가 `/api/admin/**`을 `ADMIN`에만 엽니다. 로그인하지 않은 요청은 401, 일반 회원은 403을 받습니다. 첫 관리자는 `ADMIN_EMAILS` 환경변수에 이메일을 적고 서버를 시작하면 지정됩니다.

### Grafana 모니터링

![Grafana 대시보드](docs/screenshots/grafana-overview.png)

백엔드는 Actuator와 Micrometer로 지표를 남기고, 별도 관리 포트(기본 8001)의 `/actuator/prometheus`로만 노출합니다. Prometheus가 15초마다 수집하고, Grafana에는 데이터소스와 대시보드가 자동으로 등록됩니다.

| 영역 | 패널 |
|---|---|
| 서비스 현황 | 백엔드 상태, 가동 시간, 회원·게시글·댓글·뉴스 수 |
| API 트래픽 | 엔드포인트별 초당 요청 수, 응답 시간 p50/p95/p99, 상태 코드별 응답, 5xx 오류율, 느린 엔드포인트 Top 5 |
| 서비스 이용 | 로그인 성공/실패, 회원가입·게시글·댓글 작성, 뉴스 수집과 AI 요약 실패, AI 요약 호출 시간 p95 |
| JVM · DB | 힙 메모리, CPU, GC 일시정지, 스레드, HikariCP 커넥션 풀 |

![Grafana 서비스 이용과 JVM 지표](docs/screenshots/grafana-service.png)

서비스 지표 이름은 `todaynews_` 접두사로 통일했습니다(`todaynews_auth_login_total{result}`, `todaynews_ai_summary_seconds` 등).

### Prometheus

![Prometheus 수집 대상](docs/screenshots/prometheus-targets.png)

Prometheus는 `todaynews-backend` 작업으로 백엔드 관리 포트를 15초마다 수집합니다. 수집 대상 화면에서 백엔드 연결 상태와 마지막 수집 시간을 확인할 수 있습니다.

![Prometheus 엔드포인트별 요청 수](docs/screenshots/prometheus-graph.png)

Grafana 패널과 같은 PromQL을 Prometheus에서 바로 실행해 원본 값을 확인할 수 있습니다. 위 화면은 엔드포인트별 초당 요청 수입니다.

## 성능 개선: Grafana로 병목 찾기

시연 데이터가 몇 건일 때는 모든 API가 수 ms 안에 응답해 문제가 보이지 않았습니다. 그래서 실제 운영 규모를 가정해 회원 300명, 뉴스 3,000건, 게시글 2,000건, 댓글 10,000건을 넣고(`perf/seed.sql`), 홈·게시판·상세·관리자 화면을 오가는 사용자 20명의 부하를 2분간 걸었습니다(`perf/load_test.py`).

![개선 전후 Grafana 응답 시간과 처리량](docs/screenshots/perf-grafana-compare.png)

왼쪽 구간이 개선 전, 오른쪽 구간이 개선 후입니다. 응답 시간 p95는 1초 안팎에서 수십 ms로 내려가고, 같은 사용자 수로 처리한 요청은 초당 40건대에서 1,100건대로 늘었습니다.

**찾은 병목**

| 단서 (Grafana·Prometheus) | 원인 |
|---|---|
| `/api/news` p95 1.1초, 요청량이 가장 많은 API | 화면은 24건만 보여주는데 뉴스 3,000건을 기사 원문까지 통째로 내려보냄 (응답 17.8MB, 정렬·페이지 없음) |
| `/api/admin/users`가 느린 엔드포인트 1위 (평균 791ms) | 회원마다 게시글 수·댓글 수를 따로 조회하는 N+1, 요청 한 번에 SQL 615개 |
| `/api/posts` 2.5MB | 게시글 2,000건 전체와 작성자 엔티티를 그대로 직렬화. 공개 API에 **작성자 이메일과 비밀번호 해시가 노출**되던 문제도 함께 발견 |
| 작은 API(게시글 상세·댓글)도 p95 400ms | 큰 응답이 스레드와 DB 커넥션을 오래 붙잡아 다른 요청이 줄을 섬 |
| `EXPLAIN` 결과 전부 `ALL` + `filesort` | 분류·작성일 정렬·링크 중복 확인에 쓸 인덱스가 없음 |

**개선한 것**

- 뉴스·게시판 목록을 서버 페이지네이션으로 바꾸고, 분류·검색·정렬도 서버에서 처리합니다. 뉴스는 "더 보기"로 24건씩, 게시판은 10건씩 받습니다.
- 목록은 JPQL 생성자 조회로 필요한 열만 읽습니다. 뉴스는 원문을 빼고, 게시글은 본문 앞 140자 미리보기와 댓글 수를 한 쿼리로 가져옵니다.
- 게시글 응답을 DTO로 바꿔 작성자는 id와 이름만 내보냅니다.
- 관리자 회원 목록의 개수 집계를 `GROUP BY` 두 번으로 합쳤습니다. (SQL 615개 → 5개)
- 인덱스 추가: `news(pub_date, id)`, `news(category, pub_date)`, `news(link)` 유니크, `posts(created_at, id)`, `comments(post_id, created_at)`. 목록 쿼리가 인덱스만 읽고 끝납니다.
- JSON gzip 압축, 요청마다 4줄씩 찍던 INFO 로그를 DEBUG로, `show-sql`과 `open-in-view` 기본값을 끔.
- 화면도 맞춰 바꿨습니다. 검색은 입력이 멈춘 뒤 0.3초 후 한 번만 요청하고, 늦게 도착한 이전 응답은 버립니다. 게시판 페이지 번호는 `1 … 4 5 6 … 201`처럼 현재 주변만 보여줍니다.

**결과** (동시 사용자 20명, 2분, 같은 데이터·같은 시나리오)

| 요청 | 개선 전 p95 | 개선 후 p95 | 응답 크기 |
|---|---:|---:|---|
| 홈 뉴스 목록 | 1,092ms | 30ms | 17.8MB → 58KB (gzip 1.2KB) |
| 관리자 회원 목록 | 1,303ms | 42ms | SQL 615개 → 5개 |
| 게시판 목록 | 530ms | 30ms | 2.5MB → 4KB |
| 게시글 상세 | 421ms | 17ms | |
| 전체 처리량 | 40.8 req/s | 1,147.9 req/s | 약 28배 |

원본 측정값은 `perf/result-before.txt`, `perf/result-after.txt`에 있습니다.

| 개선 전 | 개선 후 |
|---|---|
| ![개선 전 Grafana](docs/screenshots/perf-grafana-before.png) | ![개선 후 Grafana](docs/screenshots/perf-grafana-after.png) |

### 2차: 만든 인덱스가 실제로 쓰이는지 확인

1차 개선 뒤 부하를 거는 동안 DB가 실행한 모든 쿼리를 모아 시간 순으로 정렬해 보니, 가장 많은 DB 시간을 쓰는 쿼리는 목록 조회가 아니라 **페이지 수 계산용 `COUNT`** 였습니다. 인덱스는 있는데 쿼리 모양 때문에 쓰지 못하고 있었습니다.

| 쿼리 | 원인 | 전 → 후 (`ANALYZE` 실측) |
|---|---|---|
| 뉴스 목록 `COUNT` | 검색어가 없어도 `(:q IS NULL OR ... LIKE ...)` 조건이 남아 TEXT 열까지 테이블 전체를 읽음 (`ALL`) | 3.50ms → 0.33ms (인덱스만 읽음) |
| 뉴스 분류별 `COUNT` | 같은 이유 | 3.50ms → 0.18ms (`category, pub_date` 인덱스) |
| 게시판 목록 `COUNT` | 쓰지 않는 `users` JOIN과 빈 검색 조건 | 2.07ms → 0.22ms |
| 관리자 통계: 7일 게시글 수 | 게시글 행을 본문째 읽어 Java에서 날짜별로 묶음 | 1.08ms → 0.26ms (`created_at` 범위 검색 + `GROUP BY`) |
| 관리자 통계: 요약 없는 뉴스 수 | TEXT 열은 인덱스를 걸 수 없어 전체 스캔 | 3.05ms → 0.01ms (가상 열 `has_summary` + 인덱스) |

- 검색어 유무·분류 유무에 따라 쿼리를 나눠, 검색하지 않을 때는 `COUNT`가 인덱스만 읽도록 했습니다. `LIKE '%검색어%'`는 B-tree 인덱스를 쓸 수 없으므로 분류 조건으로 먼저 범위를 좁힙니다.
- `summarized_content`처럼 인덱스를 걸 수 없는 TEXT 열은 DB가 계산하는 가상 열(`GENERATED ALWAYS AS ... VIRTUAL`)을 만들어 인덱스를 걸었습니다. 애플리케이션은 읽기만 합니다.
- 외래키 인덱스도 확인했습니다. `comments(post_id, created_at)` 복합 인덱스를 추가하자 MariaDB가 `post_id` 단독 외래키 인덱스를 스스로 정리해 중복 인덱스가 남지 않았고, 댓글 목록과 게시판의 댓글 수 서브쿼리는 이 복합 인덱스로 0.03~0.05ms에 끝납니다.

| 요청 | 1차 후 p95 | 2차 후 p95 |
|---|---:|---:|
| 홈 뉴스 목록 | 30ms | 19ms |
| 분류별 뉴스 | 27ms | 19ms |
| 게시판 목록 | 30ms | 17ms |
| 관리자 통계 | 76ms | 56ms |
| 전체 처리량 | 1,147.9 req/s | 1,892.6 req/s |

처음과 비교하면 같은 사용자 20명으로 처리하는 요청이 초당 40.8건에서 1,892.6건으로 약 46배가 됐습니다. 원본 측정값은 `perf/result-after-index.txt`에 있습니다.

## 보안 점검과 개선

기능을 다 만든 뒤 외부 입력이 들어오는 지점(로그인, 글·댓글 API, 관리자 API, 화면, 의존성)마다 "어떻게 악용할 수 있을까"를 먼저 따져 보고 OWASP Top 10 기준으로 점검했습니다. 고친 뒤에는 실제 서버에 공격 요청을 보내 막히는지 확인했습니다.

**찾은 문제**

| 위험도 | 문제 | 악용하면 | 고친 방법 |
|---|---|---|---|
| 높음 | 글 작성 API가 로그인 없이 열려 있고, 작성자를 요청 본문의 `authorId`로 정함 | 로그인하지 않고 관리자 이름으로 글을 올림 | 작성·삭제는 로그인 필수, 작성자는 로그인 토큰에서 결정 |
| 높음 | 로그인 비밀번호를 횟수 제한 없이 시도 가능 | 비밀번호 무차별 대입 | 같은 IP 15분 10회 실패 시 `429` |
| 중간 | 로그인 토큰을 `localStorage`에 저장 | 화면에 XSS가 하나라도 생기면 토큰 탈취 | 토큰을 `HttpOnly` 쿠키로 옮김 |
| 중간 | 입력 길이·형식 검사가 없고, 오류 응답에 내부 예외 문구가 그대로 나감 | 1글자 비밀번호, 아주 긴 글, 내부 구조 노출 | `@Valid` 검증과 공통 오류 처리(400·401·403·404만 짧게) |
| 중간 | 배포 프론트 패키지에 알려진 취약점 9건(치명 1), 지원이 끝난 Spring Boot 3.2 | 공개된 취약점 그대로 노출 | 패키지 갱신, 빌드 도구 Vite로 교체, Spring Boot 3.5 |
| 낮음 | 다른 글 주소로 댓글 삭제 통과, 댓글 달린 글 삭제 시 500, 로그에 이메일 전체 기록, Grafana가 같은 네트워크에 열림 | 권한 확인 우회 여지, 개인정보 노출 | 소속 확인, 댓글 먼저 삭제, 이메일 가림, 127.0.0.1에만 열기 |

**로그인 토큰을 쿠키로 옮기며 따진 것**

토큰을 `localStorage`에서 `HttpOnly` 쿠키로 옮기면 스크립트가 토큰을 읽을 수 없어 XSS로 훔쳐 갈 수 없습니다. 대신 브라우저가 쿠키를 자동으로 실어 보내기 때문에, 다른 사이트가 사용자 몰래 요청을 보내는 CSRF를 새로 막아야 합니다.

```mermaid
sequenceDiagram
    participant B as 브라우저
    participant A as Spring Boot API
    B->>A: POST /api/auth/login (X-Requested-With)
    A-->>B: Set-Cookie: tn_auth=JWT · HttpOnly · SameSite=Lax · Path=/api
    Note over B: 화면 코드는 토큰을 모르고<br/>사용자 이름·권한만 메모리에 둠
    B->>A: POST /api/posts (쿠키 자동 첨부 + X-Requested-With)
    A-->>B: 200 · 작성자 = 토큰의 사용자
    Note over B,A: 다른 사이트의 폼 전송은 SameSite로 쿠키가 빠지고,<br/>헤더가 없어 403
```

- **CSRF는 두 겹으로 막았습니다.** `SameSite=Lax`라 다른 사이트에서 보낸 POST에는 쿠키가 실리지 않습니다. 또 상태를 바꾸는 요청에는 `X-Requested-With` 헤더를 요구합니다. 다른 사이트의 폼은 이 헤더를 붙일 수 없고, 스크립트로 붙이면 CORS 사전 요청에서 허용하지 않은 주소라 막힙니다.
- **새로고침해도 로그인이 유지됩니다.** 화면은 처음 열릴 때 `/api/auth/me`로 쿠키가 아직 유효한지 서버에 묻습니다.
- **부하 테스트 같은 스크립트는 `Authorization: Bearer` 헤더도 쓸 수 있습니다.** 브라우저가 자동으로 붙이지 않는 헤더라 CSRF 검사 대상에서 뺐습니다.

**로그인 시도 제한을 설계하며 정한 것**

| 결정 | 이유 |
|---|---|
| 계정이 아니라 IP 기준으로 셉니다 | 계정 기준이면 남의 계정 비밀번호를 일부러 틀려 그 사람을 잠글 수 있습니다. |
| 로그인에 성공해도 실패 기록을 지우지 않습니다 | 지우면 공격자가 자기 계정으로 한 번씩 로그인해 횟수를 초기화할 수 있습니다. |
| 서버 한 대면 메모리, 여러 대면 Redis | 메모리에 세면 서버 3대일 때 사실상 30번까지 시도할 수 있습니다. `LOGIN_LIMIT_STORE=redis`로 모든 서버가 같은 횟수를 봅니다. |
| Redis 숫자 증가와 만료 설정을 Lua 스크립트 하나로 묶었습니다 | 둘 사이에 서버가 죽으면 만료 없는 기록이 남아 그 IP가 영원히 막힙니다. |
| Redis가 멈추면 로그인을 막지 않습니다 | 보조 장치 장애로 서비스 전체 로그인이 멈추는 것보다 낫다고 봤습니다. 대신 헬스체크가 `DOWN`이 되고, 차단 횟수는 Grafana 로그인 지표(`result="blocked"`)로 봅니다. |
| Nginx는 사용자가 보낸 `X-Forwarded-For`를 버리고 실제 접속 IP로 덮어씁니다 | 프록시 뒤에서는 모든 요청이 프록시 IP로 보이므로 이 헤더로 사용자를 구분합니다. 덧붙이는 방식이면 위조한 값이 남아 매번 다른 사람인 척할 수 있습니다. |

```mermaid
flowchart LR
    U[사용자] -->|HTTPS| N[Nginx<br/>화면 · 보안 헤더 · /api 프록시]
    N -->|X-Forwarded-For = 실제 IP| A1[API 서버 1]
    N --> A2[API 서버 2]
    A1 --> RD[(Redis<br/>login:fail:IP)]
    A2 --> RD
    A1 --> DB[(MariaDB)]
    A2 --> DB
```

**검증**

| 공격·상황 | 결과 |
|---|---|
| 로그인 없이, 또는 위조한 토큰으로 글쓰기 | `401` |
| 로그인한 사용자가 본문에 `authorId: 1`(관리자)을 넣어 글쓰기 | 본인 이름으로 저장 |
| 남의 글·댓글 삭제, 일반 회원의 관리자 API 호출 | `403` |
| 쿠키로 인증된 상태에서 `X-Requested-With` 없이 글쓰기(CSRF 흉내) | `403` |
| 허용하지 않은 사이트에서 보낸 CORS 사전 요청 | `403` |
| 로그인 응답 본문, `localStorage`, `document.cookie`에서 토큰 찾기 | 모두 없음 |
| 같은 IP에서 틀린 비밀번호 11번 | 10번까지 `401`, 이후 맞는 비밀번호도 `429` (`Retry-After`) |
| 서버 A·B에 번갈아 5번씩 틀림(Redis 공유) | 11번째는 어느 서버로 가도 `429` |
| Nginx를 거쳐 `X-Forwarded-For`를 매번 바꿔 위조하며 10번 틀림 | 공격자만 `429`, 다른 IP 사용자는 정상 로그인 |
| 위 조건에서 프록시 헤더 설정을 끔 | 모두 `127.0.0.1` 한 명으로 세져 다른 사용자까지 `429` (설정이 필요한 이유) |
| `npm audit` | 배포 패키지 9건(치명 1) → 0건, 개발 도구 포함 0건 |

보안 수정 뒤에도 같은 부하 테스트에서 처리량은 초당 약 1,900건, 오류 0건으로 성능 변화는 없었습니다.

**남은 과제**

- 로그인 제한은 IP 단위라 여러 IP를 돌려 쓰는 공격은 IP마다 10번씩 시도할 수 있습니다. 실서비스라면 계정별 지연(실패가 쌓일수록 응답을 늦춤)이나 CAPTCHA를 더하는 것을 검토합니다.
- 로그인 토큰은 1시간짜리 하나만 씁니다. 로그아웃해도 토큰 자체는 만료 전까지 유효하므로, 짧은 액세스 토큰과 서버에 저장하는 리프레시 토큰으로 나누면 즉시 무효화할 수 있습니다.

## UI/UX 설계

경제 뉴스를 빠르게 훑는 서비스라는 점에 맞춰, 목록에서 바로 요약 첫 문장을 읽고 필요한 기사만 열어보도록 화면 구조와 디자인 시스템을 설계했습니다.

**디자인 시스템**

- 색·간격·반경·그림자를 `styles/global.css`의 CSS 변수로 모으고 버튼, 입력창, 카드, 모달 스타일을 공통 클래스로 통일했습니다. 화면별 스타일은 `*.module.css`(CSS Modules)로 나눠 이름이 서로 겹치지 않습니다.
- 본문은 한글 가독성이 좋은 Pretendard를 쓰고, 숫자는 `tabular-nums`로 자릿수를 맞췄습니다.
- 등락 색은 국내 증시 관례대로 상승 빨강, 하락 파랑을 기준으로 잡았습니다.
- 아이콘은 이모지 대신 Lucide SVG를 `Icon` 컴포넌트로 감싸 사용합니다.

**사용성**

- 로딩 중에는 스켈레톤 카드를, 실패하면 다시 시도 버튼을, 결과가 없으면 안내 문구를 보여줍니다.
- 로그인·회원가입·글쓰기·댓글의 오류를 `alert()` 대신 입력란 바로 아래에 표시하고, 삭제 확인도 브라우저 `confirm()` 대신 앱의 확인 대화상자로 묻습니다(취소에 먼저 포커스).
- 작성 중인 글이 있으면 페이지를 떠나기 전에 확인합니다(앱 안 이동은 확인 대화상자, 탭 닫기는 브라우저 확인창).
- 뉴스 필터와 게시판 검색·정렬·페이지는 URL에 남아 새로고침이나 공유 후에도 같은 화면이 열립니다.

**접근성**

- 본문 바로가기 링크, 키보드 포커스 표시, 모달 안 포커스 순환과 Esc 닫기를 지원합니다.
- 모든 입력란에 보이는 라벨을 두고, 아이콘 버튼에는 `aria-label`을 붙였습니다. 모바일에서 아이콘만 보이는 메뉴도 이름은 스크린리더가 읽습니다.
- 화면을 옮기면 탭 제목을 바꾸고 포커스를 새 본문으로 옮깁니다.
- 버튼과 링크는 터치하기 쉽도록 높이 44px 안팎으로 맞추고, `prefers-reduced-motion` 설정 시 애니메이션을 끕니다.

## API 호출 재시도 정책

외부 API가 느리거나 일시적으로 실패해도 뉴스 수집이 멈추지 않도록, 호출마다 시간 제한을 두고 다시 보내도 되는 실패만 정해진 횟수 안에서 재시도합니다.

| 호출 | 시간 제한 | 재시도 |
|---|---|---|
| Perplexity 요약 | 한 번에 30초 | 429·5xx·연결 실패·시간 초과일 때만 1초 → 2초 간격으로 2번. 400·401은 바로 실패 |
| 연합뉴스 RSS | 연결 5초, 읽기 10초 | 없음. 실패한 분류는 로그를 남기고 건너뜀 |
| 주가 예측(Highbuff) | 15초 | 없음. 화면의 다시 시도 버튼 |

요약에 끝내 실패한 기사는 저장하지 않으므로 다음 수집 때 다시 처리됩니다. 화면의 글쓰기·댓글 같은 요청은 자동으로 다시 보내지 않습니다(같은 글이 두 번 저장될 수 있어서). 값은 `perplexity.api.timeout`, `perplexity.api.max-retries`, `perplexity.api.backoff`, `rss.connect-timeout`, `rss.read-timeout`으로 바꿀 수 있고, 가짜 서버로 재시도·시간 제한을 확인하는 테스트(`ExternalCallResilienceTest`)가 있습니다.

## 프론트엔드 설계 (React + TypeScript)

| 항목 | 구현 |
|---|---|
| 언어 | TypeScript `strict` (+ `noUncheckedIndexedAccess`) |
| 상태 | 로그인 상태는 `useSyncExternalStore` 외부 저장소, 나머지는 화면 상태 |
| 경로 보호 | React Router `loader`에서 `redirect` (경로가 바뀔 때만 다시 확인) |
| 데이터 요청 | `useFetch` 훅: 키가 바뀌면 `AbortController`로 이전 요청 취소 |
| 떠나기 확인 | `useBlocker` + 앱 확인 대화상자 |
| 스타일 | CSS Modules + 공통 디자인 토큰 |
| 관리자 화면 | 관리자만 받도록 지연 로딩(`lazy`) |

- **타입을 백엔드 응답에 맞춤**: `lib/types.ts`의 타입을 Spring의 record·DTO 필드 이름과 1:1로 맞춰, 응답 모양이 바뀌면 컴파일 단계에서 걸리게 했습니다.
- **모달 공통화**: 뉴스 상세·주가 예측·확인 대화상자가 `Modal` 하나를 써서 포커스 이동·순환, Esc, 바깥 클릭, 스크롤 잠금, 닫은 뒤 포커스 복귀를 같은 방식으로 처리합니다.
- **관리자 표 성능**: 상태가 바뀔 때마다 화면을 다시 그리므로, 관리자 화면에 회원·게시글·뉴스 표 약 5,300줄을 모두 두면 탭 전환에 1.7초가 걸렸습니다. 보이는 탭만 그리고 표는 50줄씩 더 보기로 바꿔 0.06초로 줄였습니다(검색은 전체 데이터에서 합니다).
- **검증**: 타입 검사·ESLint(react-hooks 포함)·빌드를 통과시키고, 실제 백엔드에 붙여 로그인 실패/성공, 쿠키가 스크립트에 보이지 않음, 검색·분류·더 보기 요청이 한 번씩만 나감, 모달 키보드 동작, 글쓰기·떠나기 확인·댓글·삭제, 관리자 탭·권한 확인, 로그아웃 상태 열람과 로그인 후 원래 화면 복귀, 390px 화면을 브라우저에서 확인했습니다.

## 프로젝트 구조

```text
TodayNews/
├── frontend/                 # React + TypeScript + Vite 사용자 화면
│   └── src/
│       ├── styles/global.css # 디자인 토큰과 공통 스타일
│       ├── components/       # 헤더, 모달, 뉴스 목록·상세, 주가 예측, 아이콘 (+ *.module.css)
│       ├── pages/            # 뉴스·인증·게시판·관리자 화면
│       ├── lib/              # API 클라이언트(쿠키 인증), 로그인 상태, 타입, 훅, 요약 파싱·날짜 포맷
│       └── router.tsx        # 화면 경로와 로그인 확인(loader)
├── backend/                  # Spring Boot REST API
│   └── src/main/java/finalproject/springbackend/backend/
│       ├── controller/
│       ├── service/
│       ├── repository/
│       ├── entity/
│       ├── dto/
│       ├── admin/            # 관리자 API, 첫 관리자 지정
│       ├── monitoring/       # 서비스 지표(Micrometer)
│       └── security/         # JWT 쿠키·필터, CSRF 검사, 로그인 시도 제한, 권한 규칙
├── monitoring/               # Prometheus·Grafana Docker Compose, 대시보드
├── deploy/                   # 배포 예시: Nginx(화면+API 프록시), Redis(로그인 제한 공유)
├── perf/                     # 부하 테스트 데이터·스크립트·측정 결과
└── docs/screenshots/         # 포트폴리오 원본 화면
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
export COOKIE_SECURE=false   # 로컬 http 개발용. HTTPS 운영에서는 지정하지 않는다
export PERPLEXITY_API_KEY='your-api-key'
./gradlew bootRun
```

### 4. 프론트엔드 실행

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

`npm run typecheck`로 타입 검사, `npm run lint`로 ESLint, `npm run build`로 타입 검사 후 배포 파일을 만듭니다.

Node.js 20 이상이 필요합니다. 기본 주소는 프론트엔드 `http://localhost:8080`, 백엔드 `http://localhost:8000`입니다. 개발 서버는 `/api` 요청을 `API_PROXY_TARGET`의 백엔드로 넘기므로 브라우저 입장에서는 같은 주소라 로그인 쿠키가 그대로 실립니다. 로컬 http에서 실행할 때는 백엔드에 `COOKIE_SECURE=false`를 지정합니다. 프론트엔드를 다른 주소에서 띄우면 백엔드에 `CORS_ALLOWED_ORIGINS`(쉼표 구분)를 지정합니다.

### 5. 관리자 계정

가입한 계정의 이메일을 `ADMIN_EMAILS`에 넣고 백엔드를 다시 시작하면 관리자 권한이 부여됩니다.

```bash
export ADMIN_EMAILS='admin@example.com'
./gradlew bootRun
```

### 6. 모니터링 (선택)

백엔드를 실행한 상태에서 Prometheus와 Grafana를 띄웁니다.

```bash
cd monitoring
docker compose up -d
```

Grafana는 `http://localhost:3000`(기본 계정 `admin`/`admin`, 첫 로그인 때 변경), Prometheus는 `http://localhost:9090`입니다. 두 포트는 기본적으로 이 컴퓨터(127.0.0.1)에서만 열립니다. 관리 포트를 바꿨다면 `monitoring/prometheus/prometheus.yml`의 대상 주소도 함께 바꿉니다. 로컬 시연에서 로그인 없이 대시보드를 보려면 `GRAFANA_ANONYMOUS=true docker compose up -d`로 읽기 전용 접근을 켭니다.

### 7. 배포 예시: Nginx + Redis (선택)

`deploy/`에는 운영 구성을 흉내 낸 예시가 있습니다. Nginx가 빌드한 화면을 내려주고 `/api`를 백엔드로 넘기며, Redis가 로그인 실패 기록을 서버 여러 대가 함께 보도록 저장합니다.

```bash
cd frontend && npm run build
cd ../deploy && docker compose up -d        # http://localhost:8088
```

백엔드는 다음 환경변수를 더해 실행합니다.

| 환경변수 | 값 | 이유 |
|---|---|---|
| `FORWARD_HEADERS_STRATEGY` | `native` | Nginx가 넘긴 `X-Forwarded-For`로 실제 사용자 IP를 판단합니다. 없으면 모든 요청이 프록시 IP 하나로 보여, 한 사람이 10번 틀리면 모두가 막힙니다. |
| `SERVER_ADDRESS` | `127.0.0.1` 등 내부 주소 | 백엔드 포트에 직접 접속할 수 있으면 `X-Forwarded-For`를 위조해 제한을 피할 수 있으므로 Nginx만 접속하게 합니다. |
| `LOGIN_LIMIT_STORE` | `redis` | 서버가 여러 대여도 같은 실패 횟수를 봅니다. |
| `SPRING_DATA_REDIS_HOST` | Redis 주소 | 기본 `localhost` |
| `REDIS_HEALTH_ENABLED` | `true` | Redis 연결 상태를 헬스체크에 포함합니다. |

- Nginx는 사용자가 직접 접속하는 첫 프록시라서, 사용자가 보낸 `X-Forwarded-For`를 버리고 실제 접속 IP로 덮어씁니다(`$remote_addr`). 덧붙이는 방식(`$proxy_add_x_forwarded_for`)은 위조한 값이 남을 수 있습니다.
- Tomcat은 사설망·localhost 주소에서 온 `X-Forwarded-For`만 믿습니다. Nginx가 공인 IP에 있으면 `SERVER_TOMCAT_REMOTEIP_INTERNAL_PROXIES`에 그 주소(정규식)를 지정합니다.
- Redis 키는 `login:fail:<IP>`이고 첫 실패부터 15분 뒤 저절로 사라집니다. 숫자 증가와 만료 설정은 Lua 스크립트 하나로 묶었습니다. Redis가 멈추면 로그인을 막지 않고 통과시키며(가용성 우선), 헬스체크가 `DOWN`이 되어 알 수 있습니다.
- Nginx는 화면에 CSP·`X-Frame-Options` 같은 보안 헤더를 붙이고, `/actuator`는 열지 않습니다. HTTPS를 붙이면 설정 파일의 HSTS 줄을 켜고 백엔드 `COOKIE_SECURE`를 기본값(`true`)으로 둡니다.

검증 결과(로컬 Docker):

| 상황 | 결과 |
|---|---|
| 서버 A·B에 번갈아 5번씩 틀림 (Redis 공유) | 11번째 요청은 A·B 어디로 가도 `429` |
| Nginx 경유, 사용자 A가 `X-Forwarded-For`를 매번 바꿔 위조하며 10번 틀림 | A는 `429`, 다른 IP의 사용자 B는 정상 로그인(`200`) |
| 같은 조건에서 `FORWARD_HEADERS_STRATEGY`를 켜지 않음 | 모든 요청이 `127.0.0.1`로 세어져 사용자 B까지 `429` |

## API

| Method | Endpoint | 기능 |
|---|---|---|
| `POST` | `/api/auth/register` | 회원가입 |
| `POST` | `/api/auth/login` | 로그인. JWT를 HttpOnly 쿠키로 발급 (실패가 많으면 429) |
| `POST` | `/api/auth/logout` | 로그아웃 (쿠키 삭제) |
| `GET` | `/api/auth/me` | 로그인 사용자 조회 |
| `GET` | `/api/news?category=&q=&page=&size=` | 카드뉴스 목록 (최신순, 페이지 단위) |
| `GET` | `/api/news/counts` | 분류별 뉴스 수 |
| `GET` | `/api/posts?q=&sort=new\|old&page=&size=` | 게시글 목록 (검색·정렬·페이지) |
| `POST` | `/api/posts` | 게시글 작성 (로그인 필요, 작성자는 토큰으로 결정) |
| `GET` | `/api/posts/{id}` | 게시글 상세 조회 |
| `DELETE` | `/api/posts/{id}` | 작성자 게시글 삭제 |
| `GET` | `/api/posts/{id}/comments` | 댓글 조회 |
| `POST` | `/api/posts/{id}/comments` | 댓글 작성 (로그인 필요) |
| `DELETE` | `/api/posts/{id}/comments/{commentId}` | 작성자 댓글 삭제 |

관리자 API (`ADMIN` 권한 필요)

| Method | Endpoint | 기능 |
|---|---|---|
| `GET` | `/api/admin/stats` | 운영 지표 (건수, 최근 7일, 카테고리별 뉴스, 수집 상태) |
| `GET` | `/api/admin/users` | 회원 목록과 게시글·댓글 수 |
| `PATCH` | `/api/admin/users/{id}/role` | 회원 권한 변경 (`USER`/`ADMIN`) |
| `GET` | `/api/admin/posts` | 게시글 목록과 댓글 수 |
| `DELETE` | `/api/admin/posts/{id}` | 게시글과 댓글 삭제 |
| `DELETE` | `/api/admin/comments/{id}` | 댓글 삭제 |
| `GET` | `/api/admin/news` | 뉴스 목록과 요약 여부 |
| `DELETE` | `/api/admin/news/{id}` | 뉴스 삭제 |
| `POST` | `/api/admin/news/collect` | 뉴스 수집 시작 (진행 중이면 409) |
| `GET` | `/api/admin/news/collect` | 수집 진행 상태 |

## 보안과 저장소 관리

보안 점검 과정과 검증 결과는 [보안 점검과 개선](#보안-점검과-개선)에 정리했습니다.

- DB 비밀번호, JWT 서명 키, 외부 API 키는 환경변수로 분리했고 Git 기록에도 남아 있지 않습니다.
- 메트릭 엔드포인트는 서비스 포트가 아닌 관리 포트에서만 열고, Nginx로도 열지 않습니다.
- API 응답에는 `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`를, 화면에는 Nginx에서 CSP를 붙입니다. CORS는 설정한 프론트 주소만 허용합니다.
- 로그에는 이메일 전체를 남기지 않습니다.
- 의존성 설치 스크립트는 `.npmrc`의 `ignore-scripts=true`로 실행하지 않습니다.
- `.env`, 빌드 결과, 의존성 폴더, IDE 설정은 Git에서 제외합니다.
- 포트폴리오 화면에는 시연용 데이터만 사용했습니다.

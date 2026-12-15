# 구성

생산 품질 대시보드는 Codespace의 비공개 미리보기에서 실행한다.

## 스택
- Next.js 16.5.1(App Router), TypeScript 6.0.3, React 19.3.1, Node.js 22 이상. 화면은 `ui/` 디자인 라이브러리(`@repo/ui`).
- yarn workspaces: `app/`, `ui/`
- 챗봇은 Copilot SDK 1.0.34와 JSON Render 0.24.0을 사용한다. 챗봇은 원본 질문을 서버에서 해석하고 Copilot에는 답변 종류와 결과 참조만 보낸다. 서버에서 실제 숫자와 표를 채운다.

## 폴더
| 폴더 | 내용 |
|---|---|
| `app/` | Next.js 앱 |
| `ui/` | 디자인 라이브러리: 컴포넌트, 테마, 토큰 |
| `data/` | 데이터 파일(시작할 때 DB로 적재) |
| `db/init/` | DB 테이블 정의·적재 SQL |
| `mocks/api/` | WireMock 매핑(외부 API mock) |
| `scripts/demo.sh` | mock과 앱 실행 |

## 서비스 (`compose.yaml`)
| 서비스 | 이미지 | 포트 | 지금 | 나중에 |
|---|---|---|---|---|
| db | postgres:17.12 | 5432 (로컬 전용) | 시연 DB: 배치, 시정조치, 공급사 개선 요청 저장 | 운영 DB 연결은 제외 |
| api | wiremock/wiremock:3.13.2 | 8080 (로컬 전용) | 품질 기준 대역: `GET /quality/definitions` | 실제 사내 품질 기준 API 연결은 제외 |

## 환경변수 (`app/.env.example`)
| 이름 | mock 값 | 뜻 |
|---|---|---|
| `DATABASE_URL` | `postgres://app:app@localhost:5432/app` | 앱의 시연 DB 주소와 연습용 계정 |
| `API_BASE_URL` | `http://localhost:8080` | 품질 기준 대역 주소 |
| `READONLY_DATABASE_URL` | `postgres://app_readonly:app_readonly@localhost:5432/app` | 배치만 읽는 챗봇 DB 주소와 연습용 계정 |
| `GENERATIVE_UI_MODEL` | `claude-haiku-5.5` | 답변의 화면 구성을 선택하는 모델 |
| `COPILOT_GITHUB_TOKEN` (또는 `GITHUB_TOKEN`) | 저장소에 값 없음 | Codespace가 전달하는 Copilot 인증 키 |

## 실행
`bash scripts/demo.sh`로 실행한다. `.devcontainer/devcontainer.json`의 첫 포트(3000)에
비공개 미리보기를 열고 `.scratch/app.log`에 실행 기록을 남긴다. 이 스크립트는
`app/.env`가 없을 때만 예시 파일을 복사한다.

지표 이름·집계·단위·경고와 배치 위험선은 `mocks/api/__files/quality-definitions.json`에 있다.
챗봇 결과 표는 20행씩 표시하고, 조회 번호는 15분 뒤 또는 앱을 재시작하면 만료된다.
`app_readonly`는 배치를 읽을 수 있지만 배치를 변경하거나 시정조치에 접근할 수 없다.

## 공급사 품질·납기 스코어카드

`/supplier-scorecard`에서 기존 DB에 적재된 배치를 읽는다. 시연 기준(품질 85 미만,
납기 지연 4 이상)은 `app/src/lib/supplier-scorecard.ts`의 조회에만 쓰며 기존 품질 기준 대역은 바꾸지 않는다.
개선 요청은 같은 DB의 `quality_workflow.supplier_improvement_requests`에 별도로 저장한다.
목록과 이력은 `app/src/lib/quality-queries.ts`의 페이지 크기(20건)를 사용한다. 요청은 최대 4,000자이며 저장 시각은 화면에 UTC로 표시한다.
앱 실행 스크립트가 `db/init/003-supplier-improvement-requests.sql`을 다시 실행해도 기존 배치·시정조치·개선 요청은 보존한다.
새 서비스, 포트, 환경변수, 인증 키는 없으며 챗봇 계정은 개선 요청을 읽지 못한다.

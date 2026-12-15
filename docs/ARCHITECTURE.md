# 구성

아래는 승인 전 구현 계획이다. 저장소에는 앱과 대역의 기본 틀만 있다.

## 스택
- Next.js 16.5.1(App Router), TypeScript 6.0.3, React 19.3.1, Node.js 22 이상. 화면은 `ui/` 디자인 라이브러리(`@repo/ui`).
- yarn workspaces: `app/`, `ui/`
- 챗봇은 Copilot SDK와 JSON Render를 사용하고 설치 버전은 구현 시 고정한다.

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
| db | postgres:17.12 | 5432 | 시연 DB: 배치와 시정조치 저장 | 운영 DB 연결은 제외 |
| api | wiremock/wiremock:3.13.2 | 8080 | 품질 기준 대역: `GET /quality/definitions` | 실제 사내 품질 기준 API 연결은 제외 |

## 환경변수 (`app/.env.example`)
| 이름 | mock 값 | 뜻 |
|---|---|---|
| `DATABASE_URL` | `postgres://app:app@localhost:5432/app` | 앱의 시연 DB 주소와 연습용 계정 |
| `API_BASE_URL` | `http://localhost:8080` | 품질 기준 대역 주소 |
| `READONLY_DATABASE_URL` | `postgres://app_readonly:app_readonly@localhost:5432/app` | 배치만 읽는 챗봇 DB 주소와 연습용 계정 |
| `GENERATIVE_UI_MODEL` | 구현 때 Codespace 키로 사용 가능한 모델 확인 | 질문을 해석하고 답변의 화면 구성 선택 |
| `COPILOT_GITHUB_TOKEN` (또는 `GITHUB_TOKEN`) | 저장소에 값 없음 | Codespace가 전달하는 Copilot 인증 키 |

## 실행
승인 후 구현한 앱은 `bash scripts/demo.sh`로 실행한다. `.devcontainer/devcontainer.json`의
첫 포트(3000)에 비공개 미리보기를 열고 `.scratch/app.log`에 실행 기록을 남긴다.

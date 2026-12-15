# 작업 목록: 생산 품질 대시보드

**입력**: [명세](spec.md), [계획](plan.md), [모델](data-model.md), [연결 계약](contracts/interfaces.md), [시연 확인](quickstart.md)

## 1. 준비

- [X] T001 `app/package.json`, `ui/package.json`, `yarn.lock`, `app/next.config.mjs`에 호환되는 Copilot SDK와 JSON Render 버전을 고정하고 SDK 서버 번들 설정을 추가한다.
- [X] T002 [P] `app/.env.example`, `app/src/config/env.ts`에 읽기용 DB와 모델 설정을 추가하고 Codespace 키는 서버에서만 읽는다.

## 2. 공통 기반

- [X] T003 `db/init/000-readonly-role.sql`에 배치 읽기 역할, 기본 읽기 전용 트랜잭션, 쿼리 제한 시간을 설정한다.
- [X] T004 `db/init/001-schema.sql`, `db/init/002-load.sql`에 `data-model.md`의 `ProductionBatch.batch_id`, `ProductionBatch.integer_measurements`, `ProductionBatch.numeric_measurements`를 구현하고 `data/manufacturing_defect_dataset.csv`를 헤더 제외 원본 순서로 `COPY`한다.
- [X] T005 [P] `compose.yaml`, `scripts/demo.sh`에서 Postgres·WireMock 건강 상태와 Codespace 첫 전달 포트의 앱 응답을 확인하도록 시작 절차를 맞춘다.

## 3. US1 — 품질 현황 파악 (P1, 최소 시연 단위)

**독립 확인**: 첫 화면의 이름·단위·경고·숫자가 대역 정의와 DB 값에 맞고 변경된 유효 정의를 반영한다.

- [X] T006 [P] [US1] `mocks/api/mappings/quality-definitions.json`, `mocks/api/__files/quality-definitions.json`에 계약과 시연 정의를 만든다.
- [X] T007 [P] [US1] `app/src/lib/quality-definitions.ts`에서 `data-model.md`의 `QualityDefinitions.batchRisk`, `QualityDefinitions.metrics`를 검증하고 대역 불능과 잘못된 정의를 구분한다.
- [X] T008 [US1] `app/src/lib/quality-queries.ts`에 허용된 평균·개수·합계와 공통 배치 위험 판정을 매개변수 SQL로 작성한다.
- [X] T009 [US1] `app/src/components/quality-summary.tsx`, `app/src/app/page.tsx`에 지표와 경고를 `ui/`로 표시하고 기준 오류에는 사용할 수 없다는 안내를 보인다.

## 4. US2 — 위험 배치 찾기 (P1)

**독립 확인**: 전체와 위험 목록을 이동하며 원본 값, 기준 경계, 페이지 이동을 확인한다.

- [X] T010 [US2] `app/src/lib/batches.ts`, `app/src/app/api/batches/route.ts`에 공통 위험 기준, 배치 번호 순서와 전체·위험 페이지 조회를 연결한다.
- [X] T011 [US2] `app/src/components/batch-list.tsx`, `app/src/app/page.tsx`에 목록·위험 필터·페이지 이동·빈 결과와 기준 불능 상태를 붙인다.

## 5. US3 — 시정조치 기록 (P2)

**독립 확인**: 위험 배치에 조치를 등록·수정한 뒤 다시 열어 한 건만 남는지 확인한다.

- [X] T012 [P] [US3] `db/init/001-schema.sql`에 `data-model.md`의 `CorrectiveAction.batch_id`, `CorrectiveAction.action`, `CorrectiveAction.cause`, `CorrectiveAction.assignee`, `CorrectiveAction.due_date`, `CorrectiveAction.status`를 적용하고 읽기 역할은 조치 스키마에서 제외한다.
- [X] T013 [US3] `app/src/lib/capa.ts`, `app/src/app/api/capa/[batchId]/route.ts`에 조치 입력 검증, 위험 배치 신규 등록 및 기존 기록 수정, 중복과 오류 처리 규약을 구현한다.
- [X] T014 [US3] `app/src/components/capa-form.tsx`, `app/src/components/batch-list.tsx`, `app/src/lib/batches.ts`에 시정조치 양식과 조치 유무를 붙인다. 저장 실패에도 입력을 유지한다.

## 6. US4 — 데이터에 질문 (P3)

**독립 확인**: 건수는 DB와 같고 표의 다음 페이지가 열린다. 조치 질문과 변경 요청에는 응하지 않는다.

- [X] T015 [P] [US4] `ui/src/components/generative-catalog/index.ts`, `ui/src/components/generative-view/index.tsx`에 허용 블록, 검증된 렌더링, 표 페이지 조작을 만든다.
- [X] T016 [P] [US4] `app/src/lib/readonly-db.ts`, `app/src/lib/saved-queries.ts`, `app/src/app/api/rows/route.ts`에 고정 조회 틀과 파라미터 검증, 읽기 전용 트랜잭션, 저장 ID와 페이지 조회를 넣는다.
- [X] T017 [P] [US4] `app/src/lib/ui-notes.ts`에 배치 번호·불량률 단위·공통 위험 기준·허용 범위·원본에 없는 항목을 적는다.
- [X] T018 [US4] `app/src/lib/generate-ui.ts`, `app/src/app/api/chat/route.ts`에서 Copilot SDK에 허용 조회 도구만 연결하고, 결과 참조를 검증해 서버 값이나 표 ID로 채운다. 원본 데이터와 조치는 모델에 보내지 않는다.
- [X] T019 [US4] `ui/src/components/chat-widget/index.tsx`, `app/src/app/layout.tsx`에 오른쪽 아래 버튼, 접을 수 있는 채팅, 최근 질문 최대 6개 전달, 실패 안내를 구현한다.

## 7. 시연과 인계

- [X] T020 `specs/001-production-quality/quickstart.md`, `scripts/demo.sh`로 네 사용자 흐름, 적재 건수, 역할 권한, 모델 답변과 표 페이지를 확인한다. `package.json`의 린트·타입·빌드를 실행하고 두 화면 너비를 확인한다.
- [X] T021 `docs/ARCHITECTURE.md`, `docs/FEATURE_MAP.md`를 실제 구성에 맞추고 구현을 커밋·푸시한 뒤 검토 요청을 올린다. `.scratch/handback.md`에 사용 방법과 브랜치를 적는다.

## 순서와 병렬 작업

준비 → 공통 기반 → US1 공통 기준 → 나머지 화면·채팅 → 시연. US1의 대역과 정의 검증,
US2의 목록 화면과 US3의 조치 테이블, US3 등록 경로와 별도의 US4 블록·조회·도움말을
병렬로 작업할 수 있다. 조치 화면을 목록에 연결하는 작업은 US2가 끝난 후 한다.

먼저 US1의 지표를 독립 확인한 뒤 배치 목록, 조치, 챗봇을 붙인다. 시연 완료 조건은 네
기능을 모두 실제 대역과 DB로 확인하는 것이다.

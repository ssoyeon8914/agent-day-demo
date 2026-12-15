# 작업 목록: 공급사 품질·납기 스코어카드

**입력**: [명세](spec.md), [계획](plan.md), [설계 근거](research.md), [데이터 모델](data-model.md), [계약](contracts/scorecard.md).

## 1. 준비

- [X] T001 Q-004 승인을 `docs/OPEN_QUESTIONS.md`에 기록하고 `specs/002-supplier-scorecard/spec.md` 상태를 갱신한다. 승인 전 앱 파일은 변경하지 않는다.

## 2. 공통 기반

- [X] T002 `scripts/demo.sh`, `compose.yaml`, `db/init/002-load.sql`로 기존 mock과 적재 상태를 확인한다. 배치 3,240건과 기존 DB 볼륨을 유지한다.

## 3. US1 — 우선 살필 항목 찾기 (P1)

**단독 확인**: 스코어카드와 다음 페이지를 열 수 있고, 원본 값 및 네 가지 경고 조합이 DB와 일치한다.

- [ ] T003 [P] [US1] `app/src/lib/supplier-scorecard.ts`에 [데이터 모델](data-model.md)의 `production_batches.batch_id`, `production_batches.source_row`, `production_batches.supplier_quality`, `production_batches.delivery_delay`를 쓰는 배치별 페이지 조회와 두 경고 계산을 추가한다.
- [ ] T004 [P] [US1] `app/src/app/page.tsx`에 기존 UI 링크로 스코어카드 진입점을 추가하고 기존 동작을 유지한다.
- [ ] T005 [US1] `app/src/app/supplier-scorecard/page.tsx`, `app/src/components/supplier-scorecard-list.tsx`에 원본 값, 두 경고 배지, 이전·다음, 대시보드 복귀, 빈 목록과 조회 오류를 표시한다.

## 4. US2 — 개선 요청 남기기 (P2)

**단독 확인**: 한 배치에 두 건, 다른 배치에 한 건을 남기고 다시 읽으면 해당 배치의 기록만 나온다. 화면과 API에서 실패 시 성공으로 표시하지 않는다.

- [ ] T006 [US2] `db/init/003-supplier-improvement-requests.sql`에 [데이터 모델](data-model.md)의 `supplier_improvement_requests.id`, `supplier_improvement_requests.batch_id`, `supplier_improvement_requests.content`, `supplier_improvement_requests.created_at` 및 최신순 조회 인덱스를 정의한다. `scripts/demo.sh`에서 이 SQL을 반복 적용할 수 있게 한다.
- [ ] T007 [US2] `app/src/lib/supplier-improvement-requests.ts`에 배치의 이력을 최신순으로 읽고 새 기록을 추가하는 쿼리와 요청 내용 검증을 구현한다.
- [ ] T008 [US2] `app/src/app/api/supplier-improvement-requests/[batchId]/route.ts`에 [조회·추가 계약](contracts/scorecard.md)의 GET/POST와 오류 처리를 적용한다.
- [ ] T009 [P] [US2] `app/src/components/supplier-improvement-form.tsx`에 같은 계약을 사용하는 요청 창을 추가한다. 입력, 이력 페이지, 로딩·빈 이력·오류·저장 결과를 구분한다.
- [ ] T010 [US2] `app/src/components/supplier-scorecard-list.tsx`의 모든 배치 행에서 요청 창을 열 수 있게 한다.

## 5. 시연과 전달

- [ ] T011 `specs/002-supplier-scorecard/quickstart.md`에 따라 DB, lint·타입·빌드, 두 화면 폭, 기존 기능과 새 기능을 확인한다.
- [ ] T012 `docs/FEATURE_MAP.md`, `docs/ARCHITECTURE.md`, `docs/DOMAIN.md`, `docs/GLOSSARY.md`, `specs/002-supplier-scorecard/spec.md`를 실제 동작에 맞추고, 커밋·푸시 후 PR과 `.scratch/handback.md`로 전달한다.

## 의존성과 구현 순서

- 승인 T001 → 기반 확인 T002. 그 뒤 US1 조회 T003과 진입 링크 T004는 동시에 가능하며 새 화면 T005는 조회에 의존한다.
- US2 저장소는 T002 후 T006 → T007 → T008 순이다. 요청 창 T009는 계약이 정해져 있으므로 SQL·API 작업과 별도로 만들 수 있다. 화면 연결 T010은 T005, T008, T009를 모두 기다린다.
- T011은 두 흐름이 연결된 뒤, T012는 T011 뒤에 진행한다. 승인 후 먼저 경고 목록(US1)을 시연 가능한 단위로 만들고, 같은 구현 차수에 개선 요청(US2)까지 함께 전달한다.

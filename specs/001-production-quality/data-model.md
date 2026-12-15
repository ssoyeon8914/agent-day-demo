# 데이터 모델

## ProductionBatch (`public.production_batches`)

- `ProductionBatch.batch_id`: `B-0001`부터 원본 순서대로 부여한 고유 키. CSV 헤더는 순서에 포함하지 않는다. `COPY` 시 내부 행 번호를 생성하고 그 번호로 표시용 키를 만든다.
- `ProductionBatch.integer_measurements`: 빠진 값 없는 정수 열 `production_volume`, `delivery_delay`, `maintenance_hours`, `safety_incidents`, `defect_status`. `defect_status`는 원래 값(0 또는 1)만 보존한다.
- `ProductionBatch.numeric_measurements`: 빠진 값 없는 `numeric` 열 `production_cost`, `supplier_quality`, `defect_rate`, `quality_score`, `downtime_percentage`, `inventory_turnover`, `stockout_rate`, `worker_productivity`, `energy_consumption`, `energy_efficiency`, `additive_process_time`, `additive_material_cost`. 적재 시 반올림하지 않는다. `defect_rate` 단위는 1,000개당 개수다.

## QualityDefinitions (WireMock 응답)

- `QualityDefinitions.batchRisk`: `defect_rate`에 적용할 비교 방식과 유한 임계값. 시연에서는 `gte: 3`이다.
- `QualityDefinitions.metrics`: 중복 없는 ID, 빈 값이 아닌 이름과 단위, 허용 집계(`average`, `count`, `sum`), 허용 데이터 열 및 선택 경고 비교(`gte`, `gt`, `lte`, `lt`). 개수는 전체 또는 위험 행을 센다. 평균과 합계에는 수치 열이 필요하다.

## CorrectiveAction (`quality_workflow.corrective_actions`)

- `CorrectiveAction.batch_id`: `ProductionBatch.batch_id`의 외래 키이자 기본 키. 배치당 최대 한 건이다.
- `CorrectiveAction.action`: 공백만으로 저장할 수 없는 필수 조치 내용.
- `CorrectiveAction.cause`, `CorrectiveAction.assignee`, `CorrectiveAction.due_date`: 각각 선택 텍스트, 선택 텍스트, 선택 날짜(시간대 없음).
- `CorrectiveAction.status`: `in_progress`(진행 중, 신규 기본값) 또는 `completed`(완료). 등록·수정 화면에서 상태를 바꿀 수 있다.

앱 역할만 시정조치 스키마에 접근한다. 챗봇 역할은 배치 정보만 읽는다.

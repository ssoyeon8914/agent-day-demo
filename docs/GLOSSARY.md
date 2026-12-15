# 용어집

| 용어 | 뜻 | 코드 이름 |
|---|---|---|
| 생산 배치 | 파일의 한 행, 순서대로 붙인 번호로 구분 | `production_batches`, `batch_id` |
| 배치 불량률 | 배치에서 1,000개당 불량 개수. 백분율이 아님 | `defect_rate` |
| 위험 배치 | 품질 기준 대역이 정한 불량률 기준에 해당하는 배치 | `batchRisk` |
| 품질 지표(KPI) | 품질을 요약하는 숫자와 그 계산 규칙 | `metrics` |
| 시정조치(CAPA) | 문제를 바로잡기 위해 배치에 남기는 기록 | `corrective_actions` |
| 품질 기준 대역 | 지금은 실제 사내 시스템 대신 시연 기준을 돌려주는 서비스 | `api`, `/quality/definitions` |
| 공급사 품질 | 배치에 기록된 원본 `SupplierQuality` 값. 배치 자체의 품질 점수와 다름 | `supplier_quality` |
| 납기 지연 | 배치에 기록된 원본 `DeliveryDelay` 값. 단위는 확인되지 않음 | `delivery_delay` |
| 공급사 개선 요청 | 배치별로 내용과 저장 시각을 쌓는 기록. 공급사에 보내거나 시정조치를 바꾸지 않음 | `supplier_improvement_requests` (계획) |

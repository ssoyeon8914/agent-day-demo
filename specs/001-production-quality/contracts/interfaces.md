# 화면 및 연결 계약

| 연결 | 입력 | 결과 |
|---|---|---|
| 앱 → 대역 `GET /quality/definitions` | 없음 | `{ batchRisk: { field, op, threshold }, metrics: [{ id, label, aggregation, field?, scope?, unit, warning: { op, threshold } \| null }] }`. `scope`는 개수에만 `all` 또는 `risky`를 받는다. 숫자 열은 서버 허용 목록을 쓴다. |
| 화면 → `GET /api/batches?scope=all\|risky&page=1` | 정해진 범위, 양의 페이지 번호 | 배치 번호 순 20건, 전체 건수, 위험 판정과 조치 유무. 기준 불능 시 위험 판정 불가를 표기하고 위험 범위 조회는 `503`을 반환한다. |
| 화면 → `GET /api/capa/{batchId}` | 배치 번호 | 기존 조치 한 건 또는 기록 없음. 배치 없음은 `404`. |
| 화면 → `POST` 또는 `PATCH /api/capa/{batchId}` | `action`, `cause?`, `assignee?`, `dueDate?`, `status` | 저장한 행. 신규 `201`, 기존 수정 `200`. 잘못된 입력 `400`, 대상 없음 `404`, 중복 등록 `409`, 위험이 아닌 배치 신규 등록 `422`, 기준 확인 불능 `503`. |
| 화면 → `POST /api/chat` | `{ question, history }`, 최근 질문 최대 6개 | 검증된 화면 구성 또는 이유를 알리는 오류. 시정조치·미지원 범위는 조회하지 않는다. |
| 채팅 표 → `GET /api/rows?id=…&page=0` | 서버가 발행한 조회 ID, 0부터 시작하는 페이지 | 열·행·전체 건수, 페이지당 20건. ID 만료 시 `404`와 다시 질문 안내. |

시연 기준은 배치 불량률 `gte 3`, 불량률 평균 경고 `gte 3`, 위험 배치 수 경고
`gte 1`, 총 배치 수 경고 없음이다. 정확한 값과 비교한 뒤 표시만 반올림한다.

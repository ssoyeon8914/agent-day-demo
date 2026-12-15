# 화면과 요청 계약

- `/supplier-scorecard?page=1`: 기본 1페이지, 배치 번호 순으로 20건. 각 줄에는 배치 번호, 원본 공급사 품질, 단위 없는 납기 지연, 해당하는 경고 글자, ‘공급사 개선 요청’이 있다.
- `GET /api/supplier-improvement-requests/{batchId}?page=1`: 성공 시 `200`과 `{ records, total, page, pageSize }`. 기록이 없으면 빈 배열. `records`는 최신순이며 항목마다 `{ id, content, createdAt }`를 반환한다. `createdAt`은 ISO 8601 시각이다.
- `POST /api/supplier-improvement-requests/{batchId}`: JSON `{ "content": "요청 내용" }`. 성공 시 `201`과 `{ record }`. 배치와 저장 시각은 서버가 정하고 기존 기록을 덮어쓰지 않는다.
- 잘못된 배치 번호 형식·페이지·입력은 `400`, 없는 배치는 `404`, 저장소 오류는 `500`과 `{ error }`로 안내한다. 저장이 실패하면 양식은 입력을 유지한다.
- 기존 `/`, `/api/batches`, `/api/capa/{batchId}`, `/api/chat`, `/api/rows`의 계약은 그대로다.

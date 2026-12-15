# 데이터 모델

**기존 생산 배치** (`public.production_batches`): `batch_id`로 식별하고 `source_row`로 정렬한다. `supplier_quality`는 `numeric`, `delivery_delay`는 정수다. 원본과 적재 SQL은 변경하지 않는다. 품질이 85 미만인지, 지연이 4 이상인지는 읽을 때 각각 계산한다.

**공급사 개선 요청** (`quality_workflow.supplier_improvement_requests`):

| 필드 | 제약과 의미 |
|---|---|
| `id` | DB가 만든 정수 식별자(기본 키). 같은 시각의 기록을 정렬하는 데도 사용. |
| `batch_id` | 필수. 기존 배치 번호를 참조하는 외래 키. 같은 배치에 여러 건 가능. |
| `content` | 필수 텍스트. 공백만 있는 입력 거부, 최대 4,000자. |
| `created_at` | 필수 `timestamptz`. DB가 부여하는 저장 시각. |

배치별로 `created_at DESC, id DESC` 순서로 읽는다. 상태 변경, 수정, 삭제 기능은 없다. 기존 시정조치와 다른 테이블이며 챗봇 계정에는 읽기 권한을 주지 않는다.

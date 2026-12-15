# 구현 계획: 공급사 품질·납기 스코어카드

**브랜치**: `proto/supplier-scorecard` | **날짜**: 2026-12-15 | **입력**: [기능 명세](spec.md)

## 요약

대시보드에서 새 화면 `/supplier-scorecard`를 연다. 기존 배치당 한 줄에 원본 공급사 품질·납기 지연 값을 표시하고, Q-003의 두 시연 기준을 각각 적용한다. 어느 배치에서든 요청을 남기고, 같은 배치의 요청 내역을 최신순으로 확인한다.

## 기술 환경

- **언어·구성**: 기존 Node.js 22 이상, TypeScript 6.0.3, Next.js 16.5.1 App Router, React 19.3.1, `@repo/ui`. 새 의존성은 없다.
- **저장·연동**: 기존 PostgreSQL 17.12에 배치 외래 키를 가진 요청 테이블을 추가한다. 스코어카드에는 신규 외부 호출이 없고 대시보드는 기존 WireMock 3.13.2를 그대로 쓴다.
- **실행·검증**: Codespace의 비공개 3000번 포트, 기존 `scripts/demo.sh`, lint·타입·빌드, DB와 화면 시연 확인. 별도 테스트 묶음은 만들지 않는다.
- **범위·성능**: 시연 데이터 3,240건. 목록·이력은 쿼리 한 번에 20건씩 읽고 요청 이력은 배치·최신순에 맞는 인덱스를 쓴다. 별도 처리량 목표는 없다.

## 원칙 확인

| 원칙 | 설계 전·후 확인 |
|---|---|
| I. 승인한 계획 | 승인 전 문서만 올린다. 승인 후 [작업 목록](tasks.md) 범위만 구현한다. |
| II. 사내 연동 대역 | 기존 Postgres·WireMock 그대로. 새 키나 실연동 없음. |
| III. 한 디자인 체계 | 기존 Card, Table, Badge, Button, Link, Dialog, Textarea와 토큰 사용. |
| IV. 출처가 있는 수치 | 기존 DB 값 그대로 표시; DB에서 승인된 두 비교를 수행. 챗봇의 읽기 범위와 기존 위험 기준은 유지. |
| V. 실제 흐름 확인 | [시연 확인](quickstart.md)으로 화면·DB·기존 기능을 함께 확인. |

## 화면과 저장 흐름

1. 대시보드와 스코어카드에 서로 이동할 링크를 둔다. 스코어카드는 배치 번호 순서로 20건씩 나눠 보여준다. 두 경고 배지는 각각 글자로 표시한다. 좁은 화면에서도 요청 버튼과 페이지 이동을 사용할 수 있게 한다.
2. 한 배치의 ‘공급사 개선 요청’을 열면 내용 입력과 해당 배치의 저장 이력을 같은 창에 보여준다. 요청 이력은 최신순으로 20건씩, 저장 시각은 한국어로 UTC임을 붙여 표시한다. 입력은 공백만 허용하지 않고 기존 시정조치 양식과 같은 4,000자 한도를 적용한다.
3. 저장에 성공한 뒤에만 입력을 비우고 이력 첫 페이지를 다시 읽는다. 목록·이력을 읽지 못하거나 저장에 실패하면 원인을 안내하고, 저장 실패 시 작성 내용을 유지한다.
4. 새 DB에는 초기화 SQL로 테이블을 만든다. 기존 DB에는 같은 추가 SQL을 `scripts/demo.sh`에서 한 번 더 적용할 수 있게 한다. 기존 테이블·볼륨은 지우지 않는다.

## 파일 구성

| 위치 | 변경 |
|---|---|
| `app/src/app/page.tsx`, `app/src/app/supplier-scorecard/page.tsx` | 기존 화면 링크와 새 스코어카드 |
| `app/src/components/supplier-scorecard-list.tsx`, `app/src/components/supplier-improvement-form.tsx` | 목록과 요청 입력·이력 |
| `app/src/lib/supplier-scorecard.ts`, `app/src/lib/supplier-improvement-requests.ts` | 배치 조회·판정과 요청 조회·저장 |
| `app/src/app/api/supplier-improvement-requests/[batchId]/route.ts` | 요청 이력 조회와 추가 |
| `db/init/003-supplier-improvement-requests.sql`, `scripts/demo.sh` | 새 DB와 기존 DB에 같은 테이블 정의 적용 |
| `specs/002-supplier-scorecard/` | [명세](spec.md), [설계 근거](research.md), [데이터](data-model.md), [화면·요청 계약](contracts/scorecard.md), [시연 확인](quickstart.md), [작업 목록](tasks.md) |

원칙 예외 없음. 외부 발송, 공급사별 집계, 요청 수정·삭제·상태 관리, 챗봇 확대는 하지 않는다.

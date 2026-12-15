# 구현 계획: 생산 품질 대시보드

**브랜치**: `proto/production-quality` | **날짜**: 2026-12-15 | **명세**: [spec.md](spec.md)

## 요약

원본 3,240행을 순서대로 배치로 적재한다. 품질 기준 대역의 정의를 검증한 뒤 하나의
서버 계산 경로를 대시보드와 챗봇이 함께 사용한다. 문제 배치의 시정조치는 같은 DB의
별도 테이블에 한 건씩 저장한다.

## 기술 환경

- **언어와 화면**: Node.js 22 이상, TypeScript 6.0.3, Next.js App Router 16.5.1,
  React 19.3.1, Yarn workspaces, `@repo/ui`와 기존 테마·토큰.
- **저장·대역**: Postgres 17.12(`pg` 8.23.1), WireMock 3.13.2, Zod 4.6.7.
  품질 기준은 요청마다 새로 검증하며, 잘못된 기준에 조용히 기본값을 적용하지 않는다.
- **챗봇**: Copilot SDK와 JSON Render의 설치 버전을 고정한다. 모델은 허용된 조회만
  선택하며, DB 조회·페이지 처리·숫자 삽입은 서버가 한다.
- **대상·규모**: Codespace의 비공개 웹 화면 한 장, 등록·수정 양식, 오른쪽 아래 채팅.
  배치 번호 순서로 페이지당 20건, 소수 표시 두 자리. 위험 판정은 반올림 전 값으로 한다.
  1280px·390px에서 확인한다.
- **저장 정책**: 문제 배치만 신규 등록 가능하되, 기준이 변경돼도 기존 기록은 계속
  편집할 수 있게 한다. 기준을 못 받으면 목록 원본과 기존 기록은 보이되 신규 등록과
  위험 판단은 불가하다고 표시한다. 동시 등록은 중복 기록을 만들지 않는다.
- **확인**: 기존 빌드·타입·린트를 실행하고 [시연 확인 절차](quickstart.md)를 따른다.
  별도의 테스트 묶음은 추가하지 않는다.

## 원칙 확인

계획과 설계 모두 통과: 승인 전에는 문서와 원본 자료만 변경한다. 사내 품질 시스템은
WireMock으로 대신하고 모든 화면은 `ui/`를 사용한다. DB 하나를 사용하며 챗봇과
시정조치 권한을 분리한다. Codespace 실행 후 수치를 대조하고 검토 요청을 올린다.

## 저장소 구조

```text
specs/001-production-quality/
  spec.md, plan.md, research.md, data-model.md, quickstart.md, tasks.md
  contracts/interfaces.md
app/
  src/app/page.tsx, src/app/layout.tsx, src/app/api/{batches,capa,chat,rows}/
  src/components/                 # 요약, 배치 목록, 조치 양식
  src/lib/                        # 기준 검증, 공통 조회, 조치, 챗봇
  src/config/env.ts, .env.example, next.config.mjs
ui/src/components/                # 기존 화면 구성 요소 및 챗봇 블록
data/manufacturing_defect_dataset.csv
db/init/{000-readonly-role,001-schema,002-load}.sql
mocks/api/{mappings,__files}/
compose.yaml
scripts/demo.sh
```

기존 앱·디자인·대역 구성을 확장한다. 별도 서비스나 두 번째 화면 라이브러리는 추가하지 않는다.

## 복잡성

원칙 예외 없음.

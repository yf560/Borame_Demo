# 구조와 데이터 흐름

## 실행본

| 구분 | Windows 전시 프로토타입 | Ubuntu 실행본 |
| --- | --- | --- |
| 위치 | 저장소 루트 | ubuntu/ |
| 화면 | React + TypeScript | 같은 업무 화면 |
| 실행 | Vinext + Vite + Cloudflare Workers 로컬 런타임 | Next.js App Router + Node.js |
| 로그인 API | worker/index.ts | ubuntu/lib/demo-auth.mjs와 Route Handler |
| 환경변수 | .dev.vars | 로컬 .env.local / 서버 .env |
| DB | D1용 스키마·seed 초안 | SQLite 마이그레이션·seed·백업 |
| 서버 배포 | 기존 전시용 Workers 구성 | Docker Compose + Caddy HTTPS |

두 실행본의 업무 화면은 같은 개선 내용을 포함하지만 현재는 별도 소스입니다. 한쪽의 화면을 바꿀 때 다른 쪽에도 반영하고 테스트해야 합니다.

## 업무 흐름

```text
로그인
  └─ 대시보드
      ├─ 로봇 선택 → 로봇 상세 → 부품 목록 → 구매 요청
      ├─ QR 정비 → 부품 인식 → 내용 확인 → 완료
      │                                  ├─ 작업 이력
      │                                  ├─ 대시보드 완료 건수
      │                                  └─ 로봇 최근 활동
      ├─ 주행 세션 → 2D 경로 / 이벤트 / 요약
      │             └─ 경로 샘플 기반 히트맵
      └─ 구매·서식 → 요청 / 주문 상태 시뮬레이션 → PDF·CSV
```

## 데이터 보관

| 데이터 | 현재 보관 위치 | 새로고침/다른 기기 |
| --- | --- | --- |
| 로봇·부품·세션 예시 | app/page.tsx | 예시값으로 시작 |
| 새 정비 이력 | React 상태 | 새로고침 시 초기화 |
| 구매 요청·주문 상태 | 브라우저 localStorage | 같은 브라우저에서만 유지 |
| 사용자 화면 설정 | 브라우저 localStorage | 같은 브라우저에서만 유지 |
| 로그인 | 서버 서명 HttpOnly 쿠키 | 유효기간 8시간 |
| Ubuntu SQLite | 서버 파일 / Docker 볼륨 | 초기화 도구만 연결, 화면 미연동 |

QR/바코드는 브라우저에서 해독합니다. 현재 아두이노 전용 QR 또는 지정 일련번호만 부품으로 등록합니다. 같은 정비의 중복 등록을 막습니다.

## 코드 안내

- app/page.tsx: 화면과 방문 중 정비 상태
- app/demo-model.mjs: 작업 생성·필터·집계·URL 검증·세션 시간·경로·히트맵
- app/qr-scanner.tsx: 카메라 시작/종료·코드 인식·오류 안내
- app/part-scan.mjs: QR/바코드 해독과 등록 코드 확인
- app/order-management.tsx: 구매 요청·주문 상태·서식 출력
- db/schema.ts: 테넌트·사용자·로봇·부품·정비·세션·감사 스키마
- ubuntu/db/sqlite.mjs: 로컬 DB 초기화·seed·백업

## 운영 전 남은 경계

화면의 승인 버튼은 실제 결재 권한이 아닙니다. 사용자별 권한, 테넌트 격리, 서버 CRUD, 변경 감사, 동시 작업 제어, 실제 로봇 데이터 수신은 후속 개발입니다.

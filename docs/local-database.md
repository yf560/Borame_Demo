# 로컬 개발용 SQLite

실제 서버에 올리지 않고 로봇·부품·정비·주행 데이터를 조회해볼 수 있는 개발 DB입니다. 이 문서와 생성 코드는 Git에 보관하지만 **실행 중 DB 파일과 백업은 커밋하지 않습니다.**

## 만들기

저장소 루트에서:

```sh
cd ubuntu
npm ci
npm run db:local
npm run db:status
```

파일 위치: `ubuntu/data/boramae.sqlite`. 기본 경로는 ubuntu/에서 명령을 실행했을 때 기준입니다. 다른 파일을 만들려면 DATABASE_PATH 환경변수를 지정합니다.

기존 테넌트 데이터가 있으면 초기화는 실패하며 데이터를 덮어쓰지 않습니다. `db:seed`와 `db:local`은 둘 중 하나만 선택합니다. `db:local`이 스키마와 전체 로컬 예시를 생성하므로 별도 migrate/seed를 먼저 실행할 필요가 없습니다.

## 데이터

| 테이블 | 건수 | 내용 |
| --- | ---: | --- |
| tenants | 1 | 데모 고객사 |
| users | 2 | 작업자·관리자 예시, 실제 로그인과 미연결 |
| robots | 4 | 로봇·상태·누적 거리 |
| part_catalog | 7 | 기존 6종 + 아두이노 UNO R4 WiFi |
| part_instances | 25 | 로봇별 장착 6종 × 4대 + 아두이노 재고 1개 |
| maintenance_logs | 4 | 로봇별 점검 예시 |
| robot_session_logs | 8 | 주행 지표·2D 경로 JSON |
| audit_logs | 1 | 로컬 초기화 기록 |

아두이노만 발급된 QR 일련번호를 넣었습니다. 다른 부품의 QR은 NULL입니다. 제어 부품 Jetson Orin Nano도 유지합니다. 수명·가격·정비·주행은 모두 예시값입니다.

거리 단위는 km, 작동시간은 h, 수거 무게는 g입니다. 기존 seed의 거리값을 로컬 초기화 단계에서 km로 정규화합니다. 3호기의 누적 거리는 두 주행 세션 합계(15.3 + 9.1km)를 포함하도록 24.4km로 정리했습니다. 화면은 아직 별도 목데이터를 사용합니다.

현재 거리 컬럼은 SQLite INTEGER affinity이지만 SQLite 특성상 소수값을 저장할 수 있습니다. 엄격한 스키마/다른 DB로 전환할 때는 REAL 타입 마이그레이션을 검토합니다.

## 검사와 백업

```sh
npm run db:status
npm test
npm run db:backup
```

db:status는 읽기 전용으로 무결성·외래키·세션 거리 합계와 누적 거리·주행 지표 범위·시간 순서·경로 JSON을 검사합니다. 오류가 있으면 종료 코드는 1입니다.

로컬 DB 테스트는 건수·부품 장착·QR 유일성·기존 데이터 보호·실패 시 전체 롤백과 재시도 성공을 검사합니다. 백업은 ubuntu/backups/에 생성되며 Git에서 제외합니다. DB를 다시 만들려고 기존 파일을 자동 삭제하지 않습니다.

## 연결 범위

- 웹 화면의 읽기/쓰기 API는 아직 이 DB에 연결되지 않았습니다.
- users에는 로그인 비밀번호를 넣지 않습니다. 기존 로그인은 환경변수를 사용합니다.
- 실제 운영 DB·Docker 볼륨·공개 사이트에는 적용하지 않았습니다.
- Docker 런타임에는 기존 migrate/seed/backup 도구가 포함되며, 전체 로컬 fixture 생성은 개발 소스에서 실행합니다.

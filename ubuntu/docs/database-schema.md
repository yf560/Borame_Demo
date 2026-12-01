# 보라매 RaaS 초기 DB 구조

## 범위

초기 출시에서는 로봇 자산, 부품 수명, 정비 이력, 완료된 주행 세션만 저장한다. 고주기 원본 센서·SLAM 데이터는 저장하지 않고 세션 요약과 2D 경로 JSON만 저장한다.

모든 고객 소유 데이터에는 `tenant_id`를 둔다. 초기에는 단일 데모 테넌트로 시작하며, 고객별 DB 완전 분리는 보안·계약 조건이 생길 때 검토한다.

## 핵심 테이블

| 테이블 | 역할 | QR |
| --- | --- | --- |
| `tenants` | 고객사·기관 단위 | 없음 |
| `users` | 사용자와 역할 | 없음 |
| `robots` | 로봇 자산·현재 상태 | 없음 |
| `part_catalog` | 부품 종류, 수명 기준, 단가, 아이콘 키 | 없음 |
| `part_instances` | 실물 부품 재고·장착 상태 | `qr_serial`은 처음 `NULL` |
| `maintenance_logs` | 정비·교체 이력 | 선택적으로 실물 부품 연결 |
| `robot_session_logs` | 완료된 주행 세션 요약·2D 경로 | 없음 |
| `audit_logs` | 추후 승인·변경 이력 | 없음 |

## 부품 수명 규칙

- `warning_at`: 교체 임박 경고가 시작되는 숫자 기준.
- `replace_at`: 권장 교체 기준.
- `lifetime_unit`: `operating_hours`, `charge_cycles`, `condition` 중 하나.
- 배터리와 배선은 제조사 수명·현장 점검 기준이 확정되기 전까지 `NULL` 값과 상태기반 정책을 사용한다.
- `expected_service_months`는 안내용 예상 사용기간이며, 자동 수명 차감의 기준으로 사용하지 않는다.

## QR 처리 원칙

`part_catalog`에는 QR을 넣지 않는다. `part_instances.qr_serial`만 QR을 보관하며, 초기 재고와 장착 부품은 `NULL`로 둔다. QR 라벨 발급 또는 스캔 등록 시에만 고유값을 입력한다. `qr_serial`은 값이 있는 경우에만 유일해야 한다.

## 이미지 처리 원칙

부품 아이콘의 파일은 DB BLOB에 저장하지 않는다. `part_catalog.icon_key` 값(`motor`, `track`, `battery`, `compute`, `camera`, `wiring`)을 정적 아이콘 스프라이트와 매핑한다. 실제 현장 사진은 향후 R2 등 파일 저장소에 저장하고 URL만 별도 테이블 또는 메타데이터로 기록한다.

## 초기 데이터

`db/seed.sql`에는 아래의 임의 데모값이 있다.

| 코드 | 부품 | 경고 | 교체 |
| --- | --- | ---: | ---: |
| `MOT-001` | 구동 모터 | 3,000 h | 5,000 h |
| `TRK-001` | 타이어·구동 트랙 | 1,000 h | 2,000 h |
| `BAT-001` | LiFePO4 배터리팩 | 제조사 확인 필요 | 제조사 확인 필요 |
| `CMP-001` | Jetson Orin Nano | 8,000 h | 10,000 h |
| `CAM-001` | 전방 카메라 모듈 | 8,000 h | 10,000 h |
| `WIR-001` | 배선·커넥터 하네스 | 상태 점검 | 상태 점검 |

## 후속 검토 영역: 구매·행정 서식 (현재 DB 미구현)

화면의 구매요청서·주문 이력은 브라우저 `localStorage`의 목 데이터다. 아래는 향후 업무 규칙을 확정한 다음 추가할 수 있는 개념 모델이며, 현재 D1 마이그레이션이나 API에는 포함하지 않는다.

| 후보 테이블 | 주요 필드(안) | 용도 / 관계 |
| --- | --- | --- |
| `purchase_requests` | `id`, `tenant_id`, `requester_user_id`, `department`, `budget_department`, `budget_code`, `reason_type`, `reason`, `destination`, `requested_due_date`, `approval_status`, `created_at`, `updated_at` | 기관 내부 구매 요청의 헤더. 고객사 테넌트·요청자에 연결 |
| `purchase_request_items` | `id`, `request_id`, `product_code`, `description_snapshot`, `quantity`, `unit_price_snapshot`, `supply_amount`, `vat_amount` | 요청 당시 상품명·단가 스냅샷. 현재 카탈로그 변경 뒤에도 과거 문서 금액 보존 |
| `purchase_workflow_events` | `id`, `request_id`, `actor_user_id`, `event_type`, `from_status`, `to_status`, `note`, `occurred_at` | 제출·승인·반려·견적·발주·검수·정산 이벤트 감사 이력. 운영 전에는 역할별 권한 및 작성자/승인자 분리 필요 |
| `supplier_quotes` | `id`, `request_id`, `supplier_name`, `quote_number`, `supply_amount`, `vat_amount`, `valid_until`, `attachment_file_id`, `received_at` | 요청별 업체 견적 및 비교 근거. 첨부파일은 오브젝트 저장소 키로 연결 |
| `procurement_documents` | `id`, `request_id`, `document_type`, `document_number`, `version`, `file_id`, `content_hash`, `issued_at`, `issued_by_user_id` | 발주·계약·검수 등 기관 승인 문서 버전과 파일을 연결. 앱이 실제 발주를 전송한다는 뜻은 아님 |
| `delivery_inspections` | `id`, `request_id`, `delivered_at`, `inspected_by_user_id`, `result`, `note`, `evidence_file_id` | 납품 수량·상태·검수 결과를 보존 |
| `settlement_records` | `id`, `request_id`, `status`, `paid_at`, `accounting_reference`, `recorded_by_user_id` | 실제 이체 정보 대신 기관 회계 처리 상태와 전표 참조번호만 보관. 계좌·카드번호는 저장하지 않음 |

### 구매 기능 데이터 통제 제안

- 금액은 요청 시점 단가·세액·총액을 스냅샷으로 저장하고, 정정은 기존 행 덮어쓰기보다 새 문서 버전과 감사 이벤트로 기록한다.
- 모든 테이블에 테넌트 경계를 적용하고 API에서도 테넌트 권한을 재검증한다. UI 필터만으로 고객 데이터를 분리하지 않는다.
- 승인자·요청자 권한 분리, 금액별 결재선, 재승인 규칙, 첨부파일 보존기간은 고객 기관 정책에 맞게 확정 후 구현한다.
- 외부 서명·전자조달·회계/ERP 전송은 별도 보안·법무 검토 전까지 범위 밖이다.

## 적용 순서

1. `npm run db:generate`로 Drizzle 마이그레이션을 생성한다.
2. Cloudflare D1 데이터베이스를 만든 뒤 `DB` 바인딩을 연결한다.
3. 생성된 마이그레이션을 적용한다.
4. `db/seed.sql`을 한 번만 실행해 초기 데모 데이터를 넣는다.
5. 현재 화면의 `mockRobots`, `mockRobotParts`, `mockSessions`를 API 조회로 순차 교체한다.

`web/.openai/hosting.json`의 `d1`은 현재 비어 있다. 실제 D1을 만든 뒤에만 그 바인딩을 채운다.

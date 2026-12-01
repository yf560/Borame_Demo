-- Initial local-demo seed. QR serials are deliberately NULL until label issuance.
INSERT INTO tenants (id, name, status) VALUES ('TENANT-DEMO', '보라매 데모 운영본부', 'active');

INSERT INTO users (id, tenant_id, name, email, role) VALUES
  ('USER-OP-001', 'TENANT-DEMO', '최준수', 'operator@boramae.demo', 'operator'),
  ('USER-ADMIN-001', 'TENANT-DEMO', '김운영', 'admin@boramae.demo', 'tenant_admin');

INSERT INTO robots (id, tenant_id, name, model, status, current_location, battery_percent, accumulated_distance_km, accumulated_operating_hours) VALUES
  ('ROBOT-01', 'TENANT-DEMO', '보라매 1호기', 'BORAMAE-CLEANER-V1', 'cleaning', '제1활주로 · 구역 A-1', 82, 41200, 1240),
  ('ROBOT-02', 'TENANT-DEMO', '보라매 2호기', 'BORAMAE-CLEANER-V1', 'maintenance_required', '격납고 B', 45, 28700, 3180),
  ('ROBOT-03', 'TENANT-DEMO', '보라매 3호기', 'BORAMAE-CLEANER-V1', 'charging', '충전 스테이션 1', 21, 15300, 840),
  ('ROBOT-04', 'TENANT-DEMO', '보라매 4호기', 'BORAMAE-CLEANER-V1', 'standby', '제2활주로 · 구역 B-2', 97, 63800, 2660);

INSERT INTO part_catalog (code, name, category, icon_key, lifetime_unit, warning_at, replace_at, expected_service_months, replacement_policy, warning_symptoms, unit_price_krw) VALUES
  ('MOT-001', '구동 모터', '구동계', 'motor', 'operating_hours', 3000, 5000, 24, 'condition_based', '소음 증가, 발열 증가, 출력 저하', 320000),
  ('TRK-001', '타이어 · 구동 트랙', '구동계/소모품', 'track', 'operating_hours', 1000, 2000, 12, 'condition_based', '마모, 균열, 변형, 접지력 저하', 180000),
  ('BAT-001', '파워크래프트 4S LiFePO4 배터리팩', '전원', 'battery', 'charge_cycles', NULL, NULL, NULL, 'manufacturer_review', '사용시간 감소, 충전 이상, 배터리 손상·팽창', 540000),
  ('CMP-001', 'Jetson Orin Nano', '제어/컴퓨팅', 'compute', 'operating_hours', 8000, 10000, 60, 'condition_based', '부팅 오류, 과열, 연산 오류', 690000),
  ('CAM-001', '전방 카메라 모듈', '인지센서', 'camera', 'operating_hours', 8000, 10000, 36, 'condition_based', '영상 노이즈, 초점 이상, 영상 끊김', 210000),
  ('WIR-001', '배선 · 커넥터 하네스', '전장', 'wiring', 'condition', NULL, NULL, 36, 'condition_based', '피복 손상, 단선, 접촉 불량', 85000);

INSERT INTO part_instances (id, tenant_id, part_code, qr_serial, robot_id, status, installed_at, accumulated_operating_hours, accumulated_distance_km, charge_cycles, notes) VALUES
  ('PART-0001', 'TENANT-DEMO', 'MOT-001', NULL, 'ROBOT-01', 'in_use', '2026-03-01', 1420, 41200, 0, 'QR 라벨 미발급 데모 재고'),
  ('PART-0002', 'TENANT-DEMO', 'TRK-001', NULL, 'ROBOT-01', 'in_use', '2026-04-02', 880, 29600, 0, '좌측 구동 트랙'),
  ('PART-0003', 'TENANT-DEMO', 'CAM-001', NULL, 'ROBOT-01', 'in_use', '2026-02-20', 1240, 41200, 0, '전방 카메라'),
  ('PART-0004', 'TENANT-DEMO', 'BAT-001', NULL, 'ROBOT-02', 'in_use', '2025-11-04', 3180, 28700, 412, '제조사 충전 사이클 확인 필요'),
  ('PART-0005', 'TENANT-DEMO', 'CMP-001', NULL, 'ROBOT-03', 'in_use', '2025-09-15', 840, 15300, 0, '제어 컴퓨팅 보드'),
  ('PART-0006', 'TENANT-DEMO', 'WIR-001', NULL, 'ROBOT-04', 'in_use', '2025-10-11', 2660, 63800, 0, '전장 하네스');

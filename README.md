<div align="center">

<img src="public/robots/boramae-cleaning-robot-cute-v2.png" alt="보라매 청소 로봇 일러스트" width="250" />

# BORAMAE · 보라매

**QR 정비부터 로봇 자산·주행 이력·구매 행정까지 연결하는 로봇 운영 관리 웹**

![Status](https://img.shields.io/badge/status-exhibition_prototype-124A9E)
![Node](https://img.shields.io/badge/Node.js-24-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Platforms](https://img.shields.io/badge/platforms-Windows_%7C_Ubuntu-60708A)

[전시용 웹](https://boramae-raas-demo.graphic0930.chatgpt.site/) · [Windows 실행](docs/windows-setup.md) · [Ubuntu 배포](ubuntu/README.md) · [구조](docs/architecture.md) · [검증](docs/verification.md)

</div>

---

## 프로젝트 소개

보라매는 자율주행 청소 로봇을 공급한 이후 필요한 **상태 확인 → 부품 식별 → 정비 기록 → 구매 요청**을 하나의 웹에서 시연하는 프로젝트입니다.

현장 작업자는 단일 부품 포장의 QR을 읽고 정비 내용을 확인합니다. 관리 화면에서는 로봇별 부품 상태와 주행 세션을 확인하고 구매·검수 관련 서식을 사용할 수 있습니다.

현재 단계는 **전시용 프로토타입 구현·배포 및 Ubuntu 실행 환경 준비**입니다. 실제 고객 운영, 로봇 실시간 관제, 운영 DB 연동을 완료한 서비스는 아닙니다. 공개 전시 URL은 별도 배포 스냅샷이며, 저장소의 최신 개선사항이 모두 반영된 URL은 아닙니다.

## 목차

- [주요 기능](#주요-기능)
- [실행본 선택](#실행본-선택)
- [빠른 시작](#빠른-시작)
- [QR 정비 시연](#qr-정비-시연)
- [Ubuntu 배포](#ubuntu-배포)
- [기술 구성](#기술-구성)
- [저장소 구조](#저장소-구조)
- [데이터와 구현 범위](#데이터와-구현-범위)
- [검증](#검증)
- [향후 개발](#향후-개발)
- [기여와 라이선스](#기여와-라이선스)

## 주요 기능

| 영역 | 구현 내용 |
| --- | --- |
| 로그인·대시보드 | 서버 서명 쿠키 기반 데모 로그인, 로봇 현황, 교체 임박 알림, 완료 건수 |
| QR·바코드 정비 | 사용자 동작으로 카메라 시작, 부품 코드 해독, 중복 방지, 정비 확인·완료 |
| 로봇·부품 관리 | 검색·상태/위치 필터, 선택 로봇 상세, 전체 부품, 일련번호, 잔여 수명 |
| 정비 이력 연결 | 완료 내용을 작업 기록·대시보드·로봇 최근 활동에 함께 반영 |
| 주행 세션 | 날짜·로봇·구역·상태·ID 필터, 2D 경로, 세션별 시간·속도·이벤트 |
| 히트맵 | 지도와 같은 경로 좌표를 샘플링한 격자별 상대 주행 밀도 |
| 내 작업 기록 | 작업 유형·로봇·상태·기간·검색, 동적 통계와 페이지 이동 |
| 구매·행정 서식 | 상품 선택, 구매 요청, 주문 진행 상태 시뮬레이션, PDF 5종·CSV 3종 |
| 공통 화면 | 반응형 메뉴, 공지사항, 화면 밀도·알림 설정, 화면별 URL 복원 |

**핵심 시연 흐름**

```text
로봇 선택 → 단일 부품 QR 인식 → 정비 내용 확인 → 완료
                                                ├─ 작업 기록·검색·통계
                                                ├─ 대시보드 완료 건수
                                                └─ 해당 로봇 최근 활동

로봇·부품 상태 확인 → 구매 요청 → 주문 상태 기록 → 행정 서식 출력
```

## 실행본 선택

| | Windows 전시 프로토타입 | Ubuntu 서버 실행본 |
| --- | --- | --- |
| 위치 | **저장소 루트** | **ubuntu/** |
| 실행 환경 | Vinext · Vite · Cloudflare Workers 로컬 런타임 | Next.js · Node.js |
| 권장 용도 | Windows PC 로컬 시연, 기존 전시 구성 확인 | Ubuntu 자체 서버 배포 준비 |
| 설정 파일 | .dev.vars | .env.local / .env |
| DB 준비 | Drizzle SQLite 스키마, D1용 초안 | SQLite 파일 초기화·seed·백업 |
| 서버 배포 | 기존 Workers 구성 | Docker Compose · Caddy HTTPS |
| 화면 개선 | 최신 6가지 보완 반영 | 동일하게 반영 |

두 실행본은 각각 설치합니다. root와 ubuntu/의 package-lock.json을 섞거나 node_modules를 서로 복사하지 마세요. Ubuntu 실행본도 Node.js 24가 설치된 Windows에서 로컬 실행할 수 있습니다.

## 빠른 시작

### Windows · PowerShell

준비: **Node.js 24.13 이상 / 25 미만**, npm, Git.

```powershell
git clone https://github.com/yf560/Borame_Demo.git
cd Borame_Demo
npm ci
Copy-Item .dev.vars.example .dev.vars
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

.dev.vars에 다음 값을 설정합니다.

| 변수 | 설명 |
| --- | --- |
| BORAMAE_LOGIN_USERNAME | 데모 로그인 아이디 |
| BORAMAE_LOGIN_PASSWORD | 직접 지정할 비밀번호 |
| BORAMAE_SESSION_SECRET | 위 명령으로 생성한 무작위 비밀키 |

```powershell
npm run dev
```

터미널에 출력된 Local 주소로 접속합니다. 일반적인 기본 주소는 http://localhost:3000 입니다. 비밀번호와 비밀키는 저장소에 넣지 않습니다.

자세한 설명: [Windows 실행 안내](docs/windows-setup.md).

### Ubuntu · 로컬 Node.js 실행

```bash
git clone https://github.com/yf560/Borame_Demo.git
cd Borame_Demo/ubuntu
npm ci
cp .env.example .env.local
# .env.local에서 비밀번호·비밀키·APP_ORIGIN 설정
npm run dev
```

APP_ORIGIN은 브라우저에서 접속하는 주소와 일치해야 합니다. localhost와 127.0.0.1은 서로 다른 Origin입니다.

## QR 정비 시연

등록용 부품은 **아두이노 UNO R4 WiFi**입니다. QR은 웹에서 부품 정보를 등록하며 실제 기기의 전원을 제어하지 않습니다.

<div align="center">
<img src="public/qr/arduino-uno-r4-wifi.png" alt="아두이노 UNO R4 WiFi 단일 부품 등록 QR" width="230" />
</div>

[QR PNG](public/qr/arduino-uno-r4-wifi.png) · [인쇄용 SVG](public/qr/arduino-uno-r4-wifi.svg)

1. QR을 다른 화면에 표시하거나 인쇄합니다.
2. 로그인 후 정비 화면에서 로봇과 QR 형식을 선택합니다.
3. QR 스캔 시작을 누르고 카메라 사용을 허용합니다.
4. 부품·일련번호를 확인한 뒤 정비 확인과 완료를 진행합니다.
5. 작업 기록, 대시보드, 해당 로봇의 최근 활동을 확인합니다.

바코드 형식도 선택할 수 있으며 Code 128·Code 39·EAN·UPC·ITF를 해독합니다. 현재 등록 대상은 지정한 부품 코드뿐입니다. 카메라는 localhost 또는 HTTPS에서 사용합니다.

## Ubuntu 배포

Ubuntu 24.04 LTS와 Docker Engine·Compose 플러그인, 서버를 가리키는 도메인을 기준으로 구성했습니다.

```bash
cd Borame_Demo/ubuntu
cp .env.example .env
chmod 600 .env
# 도메인·인증서 이메일·로그인 계정·비밀번호·비밀키 설정
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

Caddy가 HTTPS 요청을 앱에 연결합니다. 앱 포트 3000은 서버의 루프백에만 노출하며, DB·백업·인증서 데이터는 별도 볼륨에 둡니다.

**실제 서버 업로드·DNS 전환·인증서 발급은 아직 수행하지 않았습니다.** 기존 서비스의 포트 사용 여부와 서버 방화벽을 먼저 확인해야 합니다.

상세 절차와 DB 초기화·백업: [Ubuntu README](ubuntu/README.md).

## 기술 구성

| 구분 | 기술 |
| --- | --- |
| 공통 UI | React 19 · TypeScript 5 · CSS / Tailwind CSS |
| Windows 런타임 | Vinext · Vite · Cloudflare Workers |
| Ubuntu 런타임 | Next.js 16 · Node.js 24 · standalone |
| QR / 바코드 | jsQR · ZXing |
| QR 생성 | qrcode · PNG / SVG |
| 데이터 설계 | Drizzle 스키마 · SQLite · SQL 마이그레이션 |
| Ubuntu 배포 | Docker Compose · Caddy · HTTPS · 영속 볼륨 |
| 검증 | node:test · HTTP smoke · 브라우저 시나리오 |

## 저장소 구조

```text
Borame_Demo/
├─ app/                    # Windows 프로토타입 화면·업무 모델·스캐너
├─ worker/                 # Workers 로그인 API
├─ db/                     # 스키마·예시 seed
├─ drizzle/                # SQL 마이그레이션
├─ public/
│  ├─ robots/              # 로봇 일러스트
│  ├─ parts/               # 부품 아이콘
│  ├─ maps/                # 2D 예시 지도
│  ├─ qr/                  # 부품 등록 QR
│  └─ forms/               # PDF·CSV 행정 서식
├─ tests/                  # Windows 빌드·렌더링·업무 로직 테스트
├─ docs/                   # 실행·구조·DB·검증 문서
└─ ubuntu/
   ├─ app/                 # 같은 화면 + Node.js API
   ├─ lib/                 # Node.js 로그인·세션
   ├─ db/                  # SQLite 초기화·seed·백업
   ├─ deploy/Caddyfile      # HTTPS 프록시
   ├─ Dockerfile
   └─ compose.yaml
```

[데이터 모델](docs/database-schema.md) · [구조와 데이터 흐름](docs/architecture.md)

### 로컬 DB 생성

```sh
cd ubuntu
npm run db:local
npm run db:status
```

고객사 1개·사용자 2명·로봇 4대·부품 25개·정비 4건·주행 8건의 로컬 예시 DB를 생성합니다. 기존 데이터는 덮어쓰지 않습니다. [로컬 DB 안내](docs/local-database.md)를 참고하세요. 실제 DB 파일과 백업은 Git에 올리지 않으며, 웹 화면의 DB 연결은 후속 작업입니다.

## 데이터와 구현 범위

| 구분 | 현재 상태 |
| --- | --- |
| 로봇·부품·주행 수치 | 예시 데이터 |
| 새 정비 완료 기록 | 현재 방문의 메모리 상태, **새로고침 시 초기화** |
| 구매 요청·주문 상태 | 같은 브라우저의 localStorage에 보관 |
| 로그인 | 전시용 단일 계정, 서명된 HttpOnly 세션 쿠키 |
| SQLite | Ubuntu에서 초기화·seed·백업 가능, **화면 CRUD 미연결** |
| 고객사 구분 | tenant_id 스키마 설계, 운영 권한·격리 API 미구현 |
| 부품 수명·가격 | 시연용 추산값, 제조사 확정 사양·실제 견적 아님 |
| 구매 승인·발주·지급 | 화면 시뮬레이션, 외부 결재·조달·결제 미연동 |
| 2D 지도·히트맵 | 실제 시설과 무관한 예시 지도·경로 |
| 로봇 제어·SLAM 수신 | 미연동 |

은행·기관·군의 실제 운영정보, 비밀번호, 인증 토큰, 개인키, DB 파일과 로컬 환경변수 파일은 커밋하지 않습니다. 현재 저장소의 자료는 전시용입니다.

## 검증

### Windows 프로토타입

```powershell
npm test
```

### Ubuntu

```bash
cd ubuntu
npm test
npm run build
npm run typecheck
npm run test:smoke
npm run test:standalone
```

단위 테스트는 QR·바코드 해독, 작업 생성·검색·집계, 세션 시간, 경로 기반 히트맵, URL 복원을 검사합니다. Ubuntu는 인증과 SQLite 마이그레이션·백업 테스트도 포함합니다.

[검증 절차와 환경 제한](docs/verification.md)을 참고하세요. 합성 QR 영상 검증은 실물 카메라 검수를 대체하지 않습니다.

Windows 전시 런타임에는 기존 의존성의 high/critical 경고가 남아 있습니다. 보안 업그레이드를 완료한 운영 버전으로 사용하지 마세요. 검사 결과와 범위는 [SECURITY.md](SECURITY.md)에 기록했습니다.

## 향후 개발

- [ ] 로봇·부품·정비·구매의 서버 CRUD와 영구 저장
- [ ] 사용자·고객사별 인증 및 권한 통제
- [ ] 요청자/승인자 구분과 변경 감사 이력
- [ ] 실제 로봇 세션 수신과 중복 처리
- [ ] 부품 수명 기준·납품 단가·서식의 현장 검증
- [ ] Ubuntu 실서버 배포와 HTTPS·백업 복원 검수

## 기여와 라이선스

버그를 제보할 때 실행본(Windows/Ubuntu), Node.js 버전, 재현 순서, 기대 결과와 실제 결과를 함께 남겨 주세요. 환경변수 값이나 로그인 쿠키는 첨부하지 마세요.

이 저장소에는 별도의 오픈소스 라이선스를 지정하지 않았습니다. 코드·로봇 이미지·서식의 재사용 조건은 소유자에게 확인해 주세요.

기획·요구사항·기능 우선순위와 화면 피드백을 바탕으로 AI 코딩 도구를 활용해 구현·검증을 진행한 프로젝트입니다.

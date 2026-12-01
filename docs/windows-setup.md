# Windows 전시 프로토타입 실행

이 문서는 저장소 루트의 Vinext/Cloudflare 실행본을 설명합니다. Ubuntu의 Node.js 실행본은 [Ubuntu 안내](../ubuntu/README.md)를 따릅니다.

## 준비

- Node.js 24 (24.13 이상, 25 미만)
- npm, Git, PowerShell
- QR 스캔용 카메라와 브라우저 카메라 사용 권한

프로젝트의 스크립트는 PowerShell에서 바로 실행할 수 있습니다. Bash 방식의 환경변수 대입은 필요하지 않습니다.

## 설치와 실행

```powershell
git clone https://github.com/yf560/Borame_Demo.git
cd Borame_Demo
npm ci
Copy-Item .dev.vars.example .dev.vars
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

생성한 비밀키를 .dev.vars의 BORAMAE_SESSION_SECRET에 넣고, BORAMAE_LOGIN_PASSWORD를 직접 설정합니다. 아이디 기본 예시는 junsoo123입니다. 실제 비밀번호와 비밀키는 저장소에 포함하지 않습니다.

```powershell
npm run dev
```

터미널에 출력되는 Local 주소를 브라우저로 엽니다. 일반적인 기본 주소는 http://localhost:3000 입니다. 포트가 사용 중이면 다른 포트가 출력될 수 있습니다.

## 검증

```powershell
npm test
```

빌드 후 화면 렌더링·서식 파일·QR/바코드·업무 흐름 계산 테스트를 수행합니다. 빌드만 확인하려면 npm run build를 실행합니다.

## QR 정비 시연

1. 로그인 후 정비 화면에서 로봇을 선택합니다.
2. [아두이노 전용 QR](../public/qr/arduino-uno-r4-wifi.png)을 다른 화면에 띄우거나 인쇄합니다.
3. QR 스캔 시작을 누르고 카메라 접근을 허용합니다.
4. 인식된 부품과 일련번호를 확인하고 정비 확인·완료를 진행합니다.
5. 작업 기록·대시보드·해당 로봇 최근 활동에서 완료 내용을 확인합니다.

카메라는 localhost 또는 HTTPS에서 실행합니다. 원격 PC의 HTTP IP 주소는 카메라를 사용할 수 없는 경우가 있습니다. 전용 코드는 부품을 등록하며, 실제 아두이노 기기의 전원을 제어하지 않습니다.

## 데이터와 실행 환경

- 정비 완료 기록은 현재 방문의 메모리에 남고 새로고침하면 초기화됩니다.
- 구매 요청은 현재 브라우저의 localStorage에 보관됩니다.
- 데이터는 예시이며, 실제 로봇/구매/조달 시스템과 연결되지 않습니다.
- Cloudflare D1 바인딩은 비어 있으며 화면은 DB를 조회하지 않습니다.
- .dev.vars는 Windows 프로토타입용입니다. Ubuntu는 .env.local 또는 서버의 .env를 사용합니다.
- Workers 실행 도구 오류가 발생하면 Node.js 버전, npm ci 완료 여부, 카메라 권한과 터미널 로그부터 확인합니다.

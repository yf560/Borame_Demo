# 보라매 Ubuntu 실행본

Cloudflare Workers/Vinext 의존 없이 실행하는 Next.js + Node.js 24 버전입니다. Windows 전시 프로토타입은 저장소 루트에 함께 보관합니다.

## 현재 범위

- 기존 로봇·부품·정비·주행·구매·PDF/CSV·QR 화면과 파일 유지
- Node.js 로그인/session/logout API, 서명된 HttpOnly 쿠키
- SQLite 초기화·예시 데이터 입력·백업 명령
- Docker Compose + Caddy HTTPS + 영속 볼륨 + healthcheck

**화면의 목데이터와 구매 내역 localStorage는 기존 동작을 유지합니다.** DB 초기화와 화면 DB 연결은 별개입니다. 업무 CRUD API·실제 로봇 연동·다중 사용자/테넌트 권한은 후속 작업입니다. 로그인은 전시용 단일 계정입니다.

## 로컬 실행 (Node.js 24)

```sh
npm ci
cp .env.example .env.local
```

`.env.local`에서 비밀번호와 32자 이상 무작위 `BORAMAE_SESSION_SECRET`을 설정합니다. 비밀키 생성:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
npm run dev
```

http://localhost:3000 접속. `APP_ORIGIN`은 접속 주소와 정확히 일치해야 합니다. localhost와 127.0.0.1은 다른 Origin입니다. 비밀번호를 코드에 포함하지 않습니다.

```sh
npm test
npm run build
npm run typecheck
npm run test:smoke
npm run test:standalone
npm start
```

## Ubuntu 서버 배포

권장: Ubuntu 24.04 LTS, Docker Engine/Compose 플러그인, 도메인. Docker 설치는 [공식 문서](https://docs.docker.com/engine/install/ubuntu/)를 따릅니다.

1. 이 폴더 전체를 서버 `/opt/boramae`에 복사합니다. Windows의 node_modules, .next, .env.local은 복사하지 않습니다.
2. 도메인 DNS를 서버 IP로 지정하고 80/443 포트를 허용합니다. 기존 서비스의 80/443 점유 여부를 확인합니다.
3. `.env`에 도메인·이메일·로그인 계정·비밀번호·운영용 비밀키를 입력합니다.

```sh
cd /opt/boramae
cp .env.example .env
chmod 600 .env
# .env 편집 후
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose logs --tail=100 app proxy
curl -fsS https://YOUR_DOMAIN/api/health
```

Caddy가 HTTPS 인증서를 발급하고 앱으로 연결합니다. Compose가 APP_ORIGIN을 HTTPS 도메인으로 설정하며 Secure 쿠키가 발급됩니다. 앱 포트는 외부가 아닌 127.0.0.1에만 바인딩합니다. DNS/방화벽/보안그룹은 서버 환경에 맞게 적용합니다. 원격 카메라 스캔은 HTTPS가 필요합니다.

Docker 없이도 Node.js 24에서 `npm ci`, `npm run build`, `npm start`로 실행 가능합니다. 이 경우 프로세스 관리자와 HTTPS 프록시가 별도로 필요합니다.

## 선택: SQLite 초기화·백업

로컬에서 전체 예시 DB를 만들려면 `npm run db:local`, 읽기 전용 상태 확인은 `npm run db:status`를 사용합니다. 기본 seed와 전체 로컬 초기화는 둘 중 하나만 실행합니다. [로컬 DB 상세 안내](../docs/local-database.md).

서버는 DB를 자동 seed하지 않습니다. 명시적으로 실행:

```sh
docker compose exec app node tools/database.mjs migrate
docker compose exec app node tools/database.mjs seed
docker compose exec app node tools/database.mjs backup
docker compose cp app:/app/backups ./exported-backups
```

Seed는 기존 테넌트 데이터가 있으면 거부합니다. DB는 data 볼륨, 백업은 backups 볼륨에 남습니다. `docker compose down -v`는 볼륨까지 삭제하므로 사용하지 마세요. 백업은 서버 외부에도 보관합니다.

로컬 DB 기본 경로는 `./data/boramae.sqlite`이며 DATABASE_PATH 환경변수로 변경합니다. DB 명령은 .env.local을 자동으로 읽지 않습니다. Node.js 24 node:sqlite 사용 시 실험적 API 경고가 표시될 수 있습니다.

## 화면 보완 (2026-12-02)

- 정비 완료 시 같은 방문 내 작업 기록·대시보드·로봇 최근 활동에 반영합니다. 새로고침 시 예시 데이터로 돌아가며 서버 저장을 뜻하지 않습니다.
- 작업 검색·유형/로봇/상태/기간 필터·통계·결과별 페이지 이동을 지원합니다.
- 세션 시간과 이벤트는 선택 세션 시작/종료에 맞추고, 평균 속도는 거리와 주행 시간으로 계산합니다.
- 2D 지도와 히트맵은 같은 예시 경로 좌표를 사용합니다. 히트맵은 격자별 경로 샘플의 상대 밀도입니다.
- `?page=robot-detail&robot=ROBOT-02` 같은 URL로 화면과 선택 로봇을 복원합니다.

검증: 단위 테스트 18개(로컬 DB 초기화·QR 유일성·거리 일관성·롤백 포함), 타입 검사, 프로덕션 빌드, 일반/standalone HTTP smoke, 브라우저 합성 QR 영상→정비 완료→관련 화면 갱신·검색/통계·URL 복원·주행 시간·히트맵 필터 검증. 합성 QR 검증은 실물 카메라 검수를 대체하지 않습니다.

## 이전 상태

원본 commit: `48be318d8706495b762917d83d2321e2f9ee9de8`.

- Worker 인증 → Next.js Node Route Handler
- D1 어댑터 → SQLite 파일 어댑터
- Vinext/Vite 실행 → Next.js standalone 빌드
- Sites·ChatGPT 인증 헤더 의존 제거

기존 docs/database-schema.md는 Cloudflare 원본의 설계 기록입니다. Ubuntu에서는 위 SQLite 명령을 사용합니다. 계정 확대 전에는 사용자 DB·역할·로그인 시도 제한을 구현해야 합니다.

실제 Ubuntu 서버 주소·SSH 계정·도메인은 미지정이며 서버 업로드·DNS 전환은 미수행입니다. 기존 Sites 배포는 수정하거나 중단하지 않았습니다.

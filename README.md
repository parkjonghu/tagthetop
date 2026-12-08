# TagTheTop

설치 없이 즐기는 캐주얼 웹 게임 포털. 높은 순위에 오르면 이니셜과 메시지를 남깁니다.

## 폴더
| 폴더 | 내용 |
|---|---|
| `web/` | 화면(정적 파일). 공개 페이지와 관리자 페이지 |
| `server/` | 서버 코드. `/api/` 아래 주소를 처리 (Cloudflare Workers) |
| `database/migrations/` | DB 표 정의와 변경 이력. 번호 순서대로 적용 (Cloudflare D1) |
| `game-sdk/` | 게임사가 게임에 넣는 연결 코드 |
| `design/tools/` | 화면 파일을 만드는 스크립트 |
| `tests/` | 서버 전체 흐름 자동 점검 |
| `docs/` | 구조와 운영 규칙 |

자세한 내용은 [docs/architecture.md](docs/architecture.md).

## 실행
```
npm install
npm run db:local   # 로컬 DB 만들기
npm run dev        # http://localhost:8787
npm test           # 자동 점검
```
로컬 실행에는 `.dev.vars` 파일이 필요합니다(저장소에는 올리지 않음). `docs/architecture.md`의 "비밀 값" 참고.

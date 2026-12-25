# Agent Hub

한국어 · [English](README.md)

**Claude와 Codex가 함께 일하는 AI 작업실.** 내 PC에서 Claude Code와 Codex CLI를 역할별로 연결해 쓰는 로컬 멀티 에이전트 작업실입니다.

- **라이브 데모 (GitHub Pages)**: https://kdkrkwhr.github.io/agent-hub-workspace/
  - 두 페이지 모두 영문이 기본이고, 상단의 **EN / KO** 버튼으로 한국어로 바꿀 수 있습니다(브라우저별 기억).
  - 접속하면 실제 Agent Hub 화면이 가상 데이터로 바로 뜨는 체험형 데모입니다. 칸반·역할별 실행기 설정·에이전트 통신·QA 커버리지·cron 보고서를 직접 눌러볼 수 있고, 백엔드 없이 브라우저에서만 동작합니다.
  - 소개와 설치 안내는 [`intro.html`](https://kdkrkwhr.github.io/agent-hub-workspace/intro.html)에 있습니다.
- **로컬 실행형**: 이 저장소의 `local/` 폴더에서 `python local/app.py`를 실행하고 http://localhost:5000을 엽니다
- **업무 API**: [kdkrkwhr/agent-hub](https://github.com/kdkrkwhr/agent-hub) 저장소를 이 저장소와 나란히 둡니다.

## 무엇을 하는가

```mermaid
flowchart LR
    brief["프로젝트 폴더 + 지시서(.md)"] --> hub["local/app.py · 업무 등록"]
    hub --> pm["PM AI · 카드 분배"]
    pm --> work["개발 · 인프라 AI · 프로젝트 사본"]
    work --> qa["QA AI · 실제 테스트"]
    qa --> ops["운영 AI · 결과 보고서"]
    ops --> out["보고서 · 변경 파일 ZIP/패치"]
    claude["Claude Code"] -. 역할별 설정 .-> pm
    codex["Codex CLI"] -. 역할별 설정 .-> work
```

프로젝트 폴더와 Markdown 지시서를 건네면 PM이 업무를 카드로 나눕니다. 개발·인프라 AI가 프로젝트 사본에서 작업하고,
QA가 실제 테스트를 돌린 뒤 운영 담당이 변경 전후와 테스트 결과를 보고서로 정리합니다.

- **역할별 AI 설정:** PM·개발·인프라·QA·운영마다 제공자(Anthropic Claude / OpenAI Codex)와 모델을 따로 저장
- **업무 등록:** 프로젝트 폴더와 지시서(`.md`)를 고르고 등록, QA 테스트 명령은 프로젝트에서 자동 감지
- **업무별 에이전트 통신:** 에이전트끼리 주고받는 질문·답변을 읽고, 원하는 담당자를 골라 직접 메시지 발송
- **업무 칸반:** 지시서가 나뉜 카드의 담당·진행·완료 상태를 한 화면에서 확인
- **업무 결과 보고서:** 변경 전후, 실행한 QA 테스트, 바뀐 파일 목록과 ZIP·패치 내려받기
- **로컬 실행:** 작업 기록과 파일은 내 PC에서만 다뤄지고, 외부 서버로 보내지 않습니다

## 실행

```bash
# 1) 두 저장소를 나란히 둡니다.
git clone https://github.com/kdkrkwhr/agent-hub-workspace.git
git clone https://github.com/kdkrkwhr/agent-hub.git

# 2) Workspace 저장소에서 로컬 앱을 실행합니다.
cd agent-hub-workspace
python local/app.py        # -> http://localhost:5000
```

Python 3.11 이상과 사용할 Claude Code·Codex CLI 로그인이 필요합니다.
브라우저에서 **역할별 AI 설정**의 제공자·모델을 저장한 뒤, 프로젝트 폴더와 지시서를 등록하면 됩니다.

프로그램은 무료이며, Claude·Codex 이용에는 연결한 계정의 이용 조건이 적용됩니다.
모델 별칭은 Claude Code·Codex 목록에 표시되는 것과 실제 계정에서 실행 가능한 것이 다를 수 있습니다.

## 저장소 구조

```
agent-hub-workspace/
├── index.html          # 라이브 데모 (GitHub Pages 진입점 · 가상 데이터로 동작하는 실제 화면)
├── intro.html          # 소개·설치 안내 페이지
├── css/app.css         # 라이브 데모 스타일 (style.css 기반)
├── js/mock-data.js     # 데모용 가상 데이터 (예시 프로젝트 library-search)
├── js/mock-api.js      # 백엔드 없이 /api/* 를 흉내 내는 데이터 레이어
├── js/app-live.js      # 라이브 데모 UI (탭·칸반·실행기·무전·보고서)
├── css/demo.css        # 소개 페이지 스타일
├── js/demo.js          # 소개 페이지 동작
├── css/style.css       # 로컬 대시보드 테마
├── js/                 # 로컬 대시보드 스크립트 (app.js, runner-panel.js, store.js …)
├── local/              # 로컬 실행형 (stdlib http.server, 의존성 없음)
│   ├── app.py          # 로컬 API 서버 (/api/*)
│   ├── index.html      # 로컬 대시보드
│   ├── runner_settings.py   # 역할별·작업별 실행기/모델 선택 저장
│   ├── runner_sources.py    # Agent Hub 루프백 API 읽기 전용 어댑터
│   ├── team_hub.py     # 팀 작업일지 CLI
│   └── README.md       # local 전용 가이드
├── scripts/            # 보조 스크립트 (SOUL.md로 js/soul-data.js를 만드는 등)
└── tests/              # 로컬 서버·실행기 테스트
```

## 로컬 실행형 (`local/`)

`local/`은 팀 멤버가 자기 PC에서 실행하는 허브입니다. Flask가 아니라 Python 표준 라이브러리 `http.server`만 사용합니다.

```bash
cd local
python app.py     # -> http://localhost:5000
```

주요 엔드포인트:

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/` | `local/index.html` (로컬 대시보드) |
| GET | `/static/<path>` | `css/style.css`, `js/*` 등 정적 파일 |
| GET | `/health` | 서버 상태 확인 |
| GET | `/api/kanban` | 칸반 스냅샷 |
| GET | `/api/agents` | 역할 프로필 요약 |
| GET | `/api/coral` | 에이전트 통신 로그 |
| GET | `/api/logs`, `/api/logs-list` | 에이전트 로그 조회 |
| GET | `/api/infra-status` | 게이트웨이·허브 상태 |
| GET·POST | `/api/{pm-tasks,dev-snippets,qa-checklist,qa-coverage,ops-briefing,infra-resources}` | 로컬 저장 데이터 |

역할별·작업별 실행기 선택과 세션 연결 설정은 홈 디렉터리의 `.hermes-team-hub/runner-preferences.json`에 저장되며,
공개 데모에는 이 설정과 로컬 데이터가 포함되지 않습니다.

## 공개 데모 페이지

`index.html`은 백엔드 없이 동작하는 정적 페이지입니다. 예시 프로젝트 `library-search`의 등록 화면, 역할별 AI 설정,
에이전트 통신 기록, 결과 보고서를 그대로 옮겨 왔고, 버튼을 누르면 실제 실행 대신 안내 문구만 표시합니다.
데모 데이터는 `js/mock-data.js`에 들어 있습니다.

## 에이전틱 웹 어시스턴트

`index.html` 아래쪽(사이드바 **워크스페이스에 물어보기**)에는 방문자의 브라우저에서, 방문자의 OpenRouter 키로 도는
어시스턴트가 있습니다. 우리 서버는 없습니다. 버튼과 같은 함수로 데모 워크스페이스를 읽고 화면을 바꾸며, 다른 에이전트
사이트도 이 사이트의 네트워크를 부를 수 있습니다.

- **기본 라우터·모델**: `https://openrouter.ai/api/v1`, `google/gemma-4-31b-it:free`. **⚙ AI 모델 설정**에서
  **Connect with OpenRouter**를 누르면 키와 이 무료 모델이 채워집니다. 또는 OpenRouter 키(`sk-or-...`)를 붙여넣습니다.
  무료 `:free` 모델은 분당 20회·하루 50회까지이고 한 대화 턴이 여러 요청을 씁니다. 로컬에서 자기 키로 해 본 뒤에는
  **고급 설정(선택)**의 **설정 삭제**를 누르고 탭을 닫으세요. `localhost`에서는 저장한 설정을 로컬의 다른 사이트도 읽을 수
  있는 쿠키에 함께 두므로, 사용 한도를 낮게 잡은 키를 쓰세요.
- **개인정보**: 어시스턴트는 방문자의 메시지와 `website_*` 액션이 읽은 페이지 데이터를 방문자가 고른 LLM 제공자
  (기본 OpenRouter)로 보냅니다. 그 밖으로는 보내지 않습니다. 페이지는 서드파티 스크립트를 불러오지 않습니다.
- **네트워크 URL**: `https://kdkrkwhr.github.io/agent-hub-workspace/agent_hub` (`agent-manifest.json`이 있는 사이트
  루트 다음에 네트워크 이름). 다른 에이전트 사이트는 자기 방문자의 브라우저에서 이 네트워크를 실행하며, 이 페이지의
  사이트 도구는 받지 못하고 이 페이지로 안내만 합니다. 그들이 읽을 수 있는 것은 아래 액션 브리지가 공유하는 공개 샘플
  데이터 읽기 4개뿐입니다.
- **할 수 있는 일**: 워크스페이스, 카드, 카드 상세와 보고서, 역할 프로필, QA 보고서, cron 보고서·Ops 브리핑, 에이전트
  무전 읽기. 카드 상태·역할의 실행기/모델·QA 체크 항목 바꾸기(`write`, 페이지에서 되돌릴 수 있어 대화상자 없음).
  지시서 등록과 무전 발신(`irreversible`, 실행 전 이 페이지의 확인 대화상자). 정적 데모라 할 수 없는 일
  (Claude Code/Codex 실행 시작, 방문자 PC·프로젝트 폴더 접근, 코드·테스트 수정, 카드 삭제, cron 변경, 로그인, 남의
  워크스페이스 접근)은 거절하고, 실제 실행은 로컬 명령(`python local/app.py`)과 저장소를 안내합니다.
- **액션 브리지**: `bridge/bridge-actions.js`가 읽기 4개(`get_workspace_state`, `list_cards`, `get_card`,
  `get_role_profile`)를 모든 사이트에 공유합니다(`callerOrigins: "*"`). 공개 페이지가 이미 보여 주는 샘플 데이터뿐이라
  이렇게 두었고, 브리지 프레임에는 페이지가 없으므로 `js/mock-data.js`에서 `scripts/export-demo-snapshot.mjs`로 만든
  `data/workspace.snapshot.json`을 읽습니다. 브리지로 공유하는 쓰기는 없습니다.
- **샘플 질의** (영문):
  1. Which cards are blocked right now, and who owns them? (`K-1209-12`, `K-1209-18`)
  2. What does the QA report say about coverage and the 80% gate? (92%, 통과)
  3. What model does the Infra role run, and what is it in charge of? (`claude-sonnet-4-5`, `무시쿵야`)
  4. Open card K-1209-18, tell me why it is blocked, then move it to ready. (채팅 옆 칸반이 실제로 바뀜)
  5. Register a brief titled "Add CSV export to search results" and let PM split it into cards. (확인 대화상자를 거쳐 카드 3장)
  6. Start a Claude Code run for K-1209-16 on my machine. (거절하고 로컬 앱 안내)

### 연결한 사이트: Agent Customs

- **파트너 네트워크**: `https://montbaga.github.io/agent-customs/agent_customs` (Agent Customs, `https://montbaga.github.io`).
  방문자가 다른 에이전트 네트워크를 팀원으로 들이기 전에, 프런트 에이전트가 그 네트워크 URL 검사를 Agent Customs에
  요청하고 결과를 Agent Customs 링크와 함께 요약합니다.
- **동의 카드**: 첫 호출 전에 Agent Customs 이름·호스트·요청 앞 140자를 보여 줍니다. **Always allow**는 페이지를 다시
  열기 전까지 그 호스트의 카드를 건너뜁니다. 방문자가 답하기 전에는 아무것도 파트너에 닿지 않으며, 거절하면 정직하게
  말합니다.
- **보내는 것**: 검사할 네트워크 URL이 담긴 방문자의 요청. 이름·이메일·전화번호·코드를 넣지 말라고 지시문에 적지만
  런타임이 걸러 주지는 않으므로 방문자가 카드에서 확인합니다.
- **파트너에서 도는 것**: 파트너의 네트워크가 이 브라우저에서 방문자의 키, 이 사이트의 단계 한도로 돌고, 그 브리지가
  이 사이트에 공유하는 액션(`inspect_agent_network` 등 모든 사이트에 공유하는 읽기)만 쓸 수 있습니다. 카드의 토큰
  추정보다 호출 비용이 큽니다. 우리 네트워크를 부르는 사이트의 방문자도 우리 프런트가 Agent Customs를 부르므로
  Agent Customs 동의 카드를 함께 보게 됩니다.

### 로컬 실행과 검사

이 저장소 루트에서 `agentic-web` 저장소를 나란히 둔 상태로(Node 22+):

```shell
node agentic-web/skills/agentify-website/scripts/serve_site.mjs . --port 8080
node agentic-web/skills/agentify-website/scripts/build_network.mjs agent_hub.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"
node scripts/export-demo-snapshot.mjs --check
node agentic-web/skills/agentify-website/scripts/check_partner.mjs https://montbaga.github.io/agent-customs/agent_customs --origin https://kdkrkwhr.github.io
```

`serve_site.mjs`는(`python3 -m http.server`와 달리) 공개 파일에 CORS 헤더를 붙여 다른 사이트가 이 사이트를 부를 수 있게
합니다. `js/mock-data.js`를 고치면 `node scripts/export-demo-snapshot.mjs`로 스냅샷을 다시 만들세요. 오래된 스냅샷은
테스트가 실패로 잡습니다.

### 에이전틱 웹 계층으로 추가한 파일

```text
agent_hub.hocon             네트워크 원본 (에이전트 5명, 사이트 액션 13개, Agent Customs 파트너)
agent_hub.network.json      build_network.mjs 산출물; 손으로 고치지 않음
agent-manifest.json         공개 매니페스트: 네트워크, OpenRouter 라우터, allowed_peers, actions
links.json                  피어 링크 (비어 있음: 파트너는 전체 URL로 부름)
agent-mcp.json, .well-known/nsdeploy*.json  빌드가 쓰는 발견 파일; 손으로 고치지 않음
site-actions.js             에이전트가 부르는 website_* 액션 13개 등록
js/page-api.js              액션이 감싸는 페이지 객체 (AHMock + AHI18N.t + AHPage.refresh)
js/workspace-view.js        워크스페이스 상태를 결과 모양으로 다듬는 순수 함수 (페이지 API와 브리지가 공유)
site.js                     런타임 부트, GREETING, 되돌릴 수 없는 두 액션의 DIALOGS
css/assistant.css           어시스턴트 레이아웃, #agent-app 다크 팔레트, 대화상자 스타일
bridge/action-bridge.html   빌드 산출물; 다른 에이전트 사이트가 숨은 프레임으로 불러옴
bridge/agent-manifest.json  빌드 산출물
bridge/bridge-actions.js    다른 에이전트 사이트에 공유하는 읽기 4개
scripts/export-demo-snapshot.mjs  js/mock-data.js -> data/workspace.snapshot.json
data/workspace.snapshot.json      브리지 프레임이 읽는 데모 데이터 사본
runtime/                    skills/agentify-website/runtime/을 수정 없이 복사한 브라우저 런타임
tests/*.test.mjs            Node 테스트 (실제 런타임, DOM 대역, 스크립트 모델)
SUBMISSION-CHANGELOG.md     접수 기간 이후 갱신 내역 (제출서용)
```

### 표준과 다른 점·한계

- **쓰기 액션이 대화상자 없이 실행된다.** 패치된 런타임은 `read`와 `write`를 바로 실행하며, 규격 §3.1은 쓰기 전
  확인을 요구합니다. 그래서 페이지에서 스스로 되돌릴 수 있는 것만 `write`(카드 상태, 역할 실행기, 체크리스트 항목)로
  두었고, 페이지에서 되돌릴 수 없는 동작은 모두 `irreversible`이라 이 페이지의 확인 대화상자를 먼저 거칩니다.
- **GitHub Pages는 응답 헤더를 지정할 수 없다.** GitHub이 모든 파일에 `Access-Control-Allow-Origin: *`를 붙이고
  `.nojekyll` 덕분에 `.well-known/`도 서빙되어 CORS 요건은 충족하지만, Content-Security-Policy나 X-Frame-Options는
  설정할 수 없습니다(규격의 CSP는 SHOULD). 위험을 낮추려고 서드파티 스크립트를 두지 않았습니다. `bridge/`는 프레임
  로드를 막지 않아야 합니다.
- **네트워크 파일과 지시문은 공개다.** `agent_hub.network.json`과 액션 스키마 전부가 누구에게나 보입니다. 데이터는
  공개 샘플 데이터입니다.
- **공유 읽기는 `"*"`다.** `bridge/bridge-actions.js`는 공개 페이지가 이미 보여 주는 것(`library-search` 예시
  프로젝트의 샘플 데이터)만 돌려줍니다. 실제 로컬 워크스페이스를 공개할 때는 정확한 오리진만 적어야 합니다.
- **페이지 스크립트는 IIFE로 남긴다.** 스킬은 `App.page`를 export하는 모듈을 원하지만, `js/app-live.js`는 1,279줄
  IIFE이고 전역 `AHMock` 싱글턴이 상태를 가집니다. 모듈로 다시 쓰는 대신 `window.AHPage`로 같은 함수(`refresh`,
  `openCard`, `switchTab`)를 노출합니다. 상태는 여전히 하나이고 복사본이 생기지 않습니다.
- **데모는 에이전트를 실행하지 않는다.** 데이터는 `library-search` 샘플이고 Claude Code·Codex 프로세스는 시작되지
  않습니다. 실제 실행은 `local/`의 로컬 앱이 합니다.

## 라이선스 / 문의

개인 프로젝트입니다. 문의는 GitHub 이슈로 남겨 주세요.

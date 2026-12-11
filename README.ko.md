# Agent Hub

한국어 · [English](README.md)

**Claude와 Codex가 함께 일하는 AI 작업실** — 내 PC에서 Claude Code와 Codex CLI를 역할별로 연결해 쓰는 로컬 멀티 에이전트 작업실입니다.

- **라이브 데모 (GitHub Pages)**: https://kdkrkwhr.github.io/agent-hub-workspace/
  - 두 페이지 모두 영문이 기본이고, 상단의 **EN / KO** 버튼으로 한국어로 바꿀 수 있습니다(브라우저별 기억).
  - 접속하면 실제 Agent Hub 화면이 가상 데이터로 바로 뜨는 체험형 데모입니다. 칸반·역할별 실행기 설정·에이전트 통신·QA 커버리지·cron 보고서를 직접 눌러볼 수 있고, 백엔드 없이 브라우저에서만 동작합니다.
  - 소개와 설치 안내는 [`intro.html`](https://kdkrkwhr.github.io/agent-hub-workspace/intro.html)에 있습니다.
- **로컬 실행형**: 이 저장소의 `local/` 폴더 → `python local/app.py` → http://localhost:5000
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

- **역할별 AI 설정** — PM·개발·인프라·QA·운영마다 제공자(Anthropic Claude / OpenAI Codex)와 모델을 따로 저장
- **업무 등록** — 프로젝트 폴더와 지시서(`.md`)를 고르고 등록, QA 테스트 명령은 프로젝트에서 자동 감지
- **업무별 에이전트 통신** — 에이전트끼리 주고받는 질문·답변을 읽고, 원하는 담당자를 골라 직접 메시지 발송
- **업무 칸반** — 지시서가 나뉜 카드의 담당·진행·완료 상태를 한 화면에서 확인
- **업무 결과 보고서** — 변경 전후, 실행한 QA 테스트, 바뀐 파일 목록과 ZIP·패치 내려받기
- **로컬 실행** — 작업 기록과 파일은 내 PC에서만 다뤄지고, 외부 서버로 보내지 않습니다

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
├── scripts/            # 보조 스크립트 (SOUL.md → js/soul-data.js 등)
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
데모 데이터는 `js/demo.js`에 들어 있습니다.

## 라이선스 / 문의

개인 프로젝트입니다. 문의는 GitHub 이슈로 남겨 주세요.

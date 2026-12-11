# Agent Hub

**A workspace where Claude and Codex work together** — a local multi-agent workspace that connects Claude Code and Codex CLI role by role on your own PC.

[한국어](README.ko.md) · English

- **Live demo (GitHub Pages)**: https://kdkrkwhr.github.io/agent-hub-workspace/
  - Opens straight into the real Agent Hub screens running on sample data. Click through the kanban board, per-role runner settings, agent radio, QA coverage and cron reports — no backend, it all runs in the browser.
  - The introduction and install guide is at [`intro.html`](https://kdkrkwhr.github.io/agent-hub-workspace/intro.html). Both pages default to English; the **EN / KO** switch at the top changes the language and is remembered in the browser.
- **Run it locally**: the `local/` folder in this repository → `python local/app.py` → http://localhost:5000
- **Task API**: keep [kdkrkwhr/agent-hub](https://github.com/kdkrkwhr/agent-hub) next to this repository.

## What it does

```mermaid
flowchart LR
    brief["Project folder + brief (.md)"] --> hub["local/app.py · register task"]
    hub --> pm["PM AI · splits into cards"]
    pm --> work["Dev · Infra AI · project copy"]
    work --> qa["QA AI · real tests"]
    qa --> ops["Ops AI · result report"]
    ops --> out["Report · changed files ZIP/patch"]
    claude["Claude Code"] -. per-role setting .-> pm
    codex["Codex CLI"] -. per-role setting .-> work
```

Hand over a project folder and a Markdown brief and PM splits the work into cards. The Dev and Infra agents work in a
copy of the project, QA runs the real tests, and the Ops agent writes before and after plus the test results into a report.

- **AI settings by role** — provider (Anthropic Claude / OpenAI Codex) and model stored separately for PM, Dev, Infra, QA and Ops
- **Register a task** — pick a project folder and a brief (`.md`); the QA test command is detected from the project
- **Agent radio per task** — read the questions and answers the agents exchange, and message the owner you want
- **Task kanban** — see owner, progress and completion of every card split from a brief on one screen
- **Task result report** — before and after, the QA tests that ran, the changed files, and ZIP/patch downloads
- **Runs locally** — work records and files stay on your PC and are never sent to an external server

## Run it

```bash
# 1) Put the two repositories side by side.
git clone https://github.com/kdkrkwhr/agent-hub-workspace.git
git clone https://github.com/kdkrkwhr/agent-hub.git

# 2) Start the local app from the workspace repository.
cd agent-hub-workspace
python local/app.py        # -> http://localhost:5000
```

You need Python 3.11 or later and a signed-in Claude Code / Codex CLI.
In the browser, save the provider and model under **AI settings by role**, then register a project folder and a brief.

The program is free; using Claude and Codex follows the terms of the accounts you connect.
Model aliases may differ from what your connected account can actually run.

## Repository layout

```
agent-hub-workspace/
├── index.html          # live demo (GitHub Pages entry · the real screens on sample data)
├── intro.html          # introduction and install guide
├── css/app.css         # live demo styles (based on style.css)
├── js/i18n.js          # English-first UI with the EN / KO switch (dictionary + engine)
├── js/mock-data.js     # sample data for the demo (example project library-search)
├── js/mock-api.js      # data layer that mimics /api/* without a backend
├── js/app-live.js      # live demo UI (tabs, kanban, runners, radio, reports)
├── css/demo.css        # intro page styles
├── js/demo.js          # intro page behaviour
├── css/style.css       # local dashboard theme
├── js/                 # local dashboard scripts (app.js, runner-panel.js, store.js …)
├── local/              # local app (stdlib http.server, no dependencies)
│   ├── app.py          # local API server (/api/*)
│   ├── index.html      # local dashboard
│   ├── runner_settings.py   # stores runner/model choice per role and per task
│   ├── runner_sources.py    # read-only adapter over the Agent Hub loopback API
│   ├── team_hub.py     # team work-log CLI
│   └── README.md       # local-only guide
├── scripts/            # helper scripts (SOUL.md → js/soul-data.js and more)
└── tests/              # local server and runner tests
```

## Local app (`local/`)

`local/` is the hub each team member runs on their own PC. It does not use Flask — only the Python standard library `http.server`.

```bash
cd local
python app.py     # -> http://localhost:5000
```

Main endpoints:

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | `local/index.html` (local dashboard) |
| GET | `/static/<path>` | static files such as `css/style.css`, `js/*` |
| GET | `/health` | server health |
| GET | `/api/kanban` | kanban snapshot |
| GET | `/api/agents` | role profile summary |
| GET | `/api/coral` | agent radio log |
| GET | `/api/logs`, `/api/logs-list` | agent log queries |
| GET | `/api/infra-status` | gateway and hub status |
| GET·POST | `/api/{pm-tasks,dev-snippets,qa-checklist,qa-coverage,ops-briefing,infra-resources}` | locally stored data |

Runner choices per role and per task, and session links, are stored in `.hermes-team-hub/runner-preferences.json`
in your home directory. The public demo contains neither these settings nor any local data.

## The public demo pages

`index.html` works without a backend. It reuses the real Agent Hub screens — task registration, per-role AI settings,
agent radio and the result report — from the example project `library-search`, and every button shows a notice instead of
running anything. Its sample data lives in `js/mock-data.js`. `intro.html` is the introduction and install guide.

Both pages are English by default. `js/i18n.js` holds the English dictionary and the small engine that switches the
rendered text to Korean when you press **KO** (the choice is remembered per browser).

## License / contact

A personal project. Please open a GitHub issue for questions.

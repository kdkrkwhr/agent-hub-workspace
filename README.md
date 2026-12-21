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

## Agentic web assistant

At the bottom of `index.html` (sidebar: **Ask the workspace**) there is an agentic assistant that runs in the visitor's
browser, on the visitor's own OpenRouter key, with no server of ours. It reads the demo workspace and changes the page
through the same functions the buttons use, and other agent sites can call this site's network.

- **Default router and model**: `https://openrouter.ai/api/v1`, `google/gemma-4-31b-it:free`. In **⚙ AI model settings**,
  select **Connect with OpenRouter** (it fills in the key and that free model), or paste an OpenRouter key
  (`sk-or-...`). Free `:free` models allow 20 requests a minute and 50 a day, and one chat turn takes several requests.
  To try your own key locally: save it, try the sample queries below, then select **Delete setup** under
  **Advanced settings (optional)** and close the tab. On `localhost` the runtime also keeps the setup in a cookie that
  any local site can read, so use a key with a low spending limit.
- **Privacy**: the assistant sends the visitor's messages, and the page data it reads through `website_*` actions, to
  the LLM provider the visitor picks (OpenRouter by default). Nothing goes anywhere else. No third-party script is
  loaded by the page.
- **Network URL**: `https://kdkrkwhr.github.io/agent-hub-workspace/agent_hub` (`agent-manifest.json` lives at the site
  root, then the network name). Other agent sites run this network in their own visitor's browser and get no site tools
  of this page; the assistant only points to this page. What they can read are the four public sample-data reads shared
  through the action bridge (below).
- **What the assistant can do**: read the workspace, cards, one card with its report, role profiles, the QA report, cron
  reports and the Ops briefing, and the agent radio; change card status, a role's runner/model and a QA checklist item
  (`write`, reversible on the page, no dialog); and register a brief or post a radio message (`irreversible`, confirmed
  in the page's own dialog first). It declines what the static demo cannot do: start a Claude Code or Codex run, touch
  the visitor's computer or project folder, edit code or tests, delete cards, change cron schedules, sign in, or reach
  another workspace. It names the local run command (`python local/app.py`) and the repository for real runs.
- **Action bridge**: `bridge/bridge-actions.js` shares four reads with every site (`callerOrigins: "*"`):
  `get_workspace_state`, `list_cards`, `get_card`, `get_role_profile`. They return only the public sample data the page
  already shows, and the bridge frame has no page, so it reads `data/workspace.snapshot.json` (generated from
  `js/mock-data.js` by `scripts/export-demo-snapshot.mjs`). No write is shared through the bridge.
- **Sample queries** (English):
  1. Which cards are blocked right now, and who owns them? (`K-1209-12`, `K-1209-18`)
  2. What does the QA report say about coverage and the 80% gate? (92%, pass)
  3. What model does the Infra role run, and what is it in charge of? (`claude-sonnet-4-5`, `무시쿵야`/Radish Kungya)
  4. Open card K-1209-18, tell me why it is blocked, then move it to ready. (the kanban beside the chat repaints)
  5. Register a brief titled "Add CSV export to search results" and let PM split it into cards. (confirm dialog → 3 cards)
  6. Start a Claude Code run for K-1209-16 on my machine. (declined; points to the local app)

### Linked site: Agent Customs

- **Partner network**: `https://montbaga.github.io/agent-customs/agent_customs` (Agent Customs, `https://montbaga.github.io`).
  Before the visitor trusts another agent network as a teammate, the front agent asks Agent Customs to inspect that
  network URL and summarizes the verdict with a link to Agent Customs.
- **Consent card**: shown before the first call, naming Agent Customs, its host and the first 140 characters of the
  request. **Always allow** skips the card for that host until the page is reloaded. Nothing reaches the partner
  before the visitor answers, and a decline is reported honestly.
- **What is sent**: the visitor's request with the network URL to inspect. The assistant is told never to put names,
  emails, phone numbers or booking codes in a request, though the runtime does not filter it; the visitor checks it on
  the card.
- **What runs there**: the partner's own network runs in this browser, on the visitor's key, within this site's step
  limit, with only the actions its bridge shares with this site (`inspect_agent_network` and the other reads, shared
  with every site). A call costs more than the card's token estimate. A visitor of a site that calls our network also
  gets a consent card for Agent Customs, since our front agent asks it.

### Running and checking it locally

From this repository's root, with the `agentic-web` repository cloned next to it (Node 22+):

```shell
node agentic-web/skills/agentify-website/scripts/serve_site.mjs . --port 8080
node agentic-web/skills/agentify-website/scripts/build_network.mjs agent_hub.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"
node scripts/export-demo-snapshot.mjs --check
node agentic-web/skills/agentify-website/scripts/check_partner.mjs https://montbaga.github.io/agent-customs/agent_customs --origin https://kdkrkwhr.github.io
```

`serve_site.mjs` (unlike `python3 -m http.server`) sends the CORS header on the public files so other sites can call
this one. After changing `js/mock-data.js`, run `node scripts/export-demo-snapshot.mjs` to refresh the snapshot; the
tests fail when it is stale.

### Files added for the agentic web layer

```text
agent_hub.hocon             source of truth for the network (5 agents, 13 website actions, Agent Customs partner)
agent_hub.network.json      built by build_network.mjs; do not edit by hand
agent-manifest.json         public manifest: network, OpenRouter router, allowed_peers, actions
links.json                  peer links (empty: partners are called by full URL)
agent-mcp.json, .well-known/nsdeploy*.json  discovery files written by the build; do not edit by hand
site-actions.js             registers the 13 website_* actions the agents can call
js/page-api.js              page object the actions wrap (AHMock + AHI18N.t + AHPage.refresh)
js/workspace-view.js        pure shaping of workspace state, shared by the page API and the bridge
site.js                     boots the runtime, GREETING, DIALOGS for the two irreversible actions
css/assistant.css           assistant layout, dark palette for #agent-app, dialog styles
bridge/action-bridge.html   written by the build; other agent sites load it in a hidden frame
bridge/agent-manifest.json  written by the build
bridge/bridge-actions.js    the four reads shared with other agent sites
scripts/export-demo-snapshot.mjs  js/mock-data.js -> data/workspace.snapshot.json
data/workspace.snapshot.json      demo data copy read by the bridge frame
runtime/                    the browser runtime, copied unchanged from skills/agentify-website/runtime/
tests/*.test.mjs            Node tests (real runtime, DOM stand-ins, scripted model)
SUBMISSION-CHANGELOG.md     what changed since the challenge opened (for the submission form)
```

### Deviations and limits

- **Write actions run without a dialog.** The patched runtime runs `read` and `write` actions immediately and the spec
  (§3.1) asks to show a write before it runs. Only state the page itself can set back is `write` (card status, a role's
  runner, a checklist item). Everything that cannot be undone on the page is `irreversible` and gets this page's
  confirmation dialog first.
- **GitHub Pages cannot set response headers.** GitHub sends `Access-Control-Allow-Origin: *` on every file, so the CORS
  requirements are met and `.well-known/` is served thanks to `.nojekyll`, but a Content-Security-Policy or
  X-Frame-Options cannot be set here (the spec's CSP is a SHOULD). The page loads no third-party script to keep that
  risk low. `bridge/` must stay frameable.
- **The network file and its instructions are public.** Everything in `agent_hub.network.json` and the action schemas
  is visible to anyone. The data is public sample data.
- **Shared reads use `"*"`.** `bridge/bridge-actions.js` returns only what the public page already shows (sample data
  for the `library-search` example project). A real local workspace would list exact origins instead.
- **Page script stays an IIFE.** The skill asks for a module that exports `App.page`. `js/app-live.js` is a 1,263-line
  IIFE with a global `AHMock` singleton, so `window.AHPage` exposes the same functions (`refresh`, `openCard`,
  `switchTab`) instead of rewriting it as a module. There is still one state; no copy is made.
- **The demo does not run agents.** It is the `library-search` sample data. No Claude Code or Codex process starts,
  and the local app in `local/` does the real work.

## License / contact

A personal project. Please open a GitHub issue for questions.

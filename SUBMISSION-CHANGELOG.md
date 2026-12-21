# Submission changelog — Cognizant Open Agentic Web Challenge

Repository: https://github.com/kdkrkwhr/agent-hub-workspace
Live demo: https://kdkrkwhr.github.io/agent-hub-workspace/
Network URL: https://kdkrkwhr.github.io/agent-hub-workspace/agent_hub

The challenge opened on 2026-11-11 (PT). This repository existed before that; everything
below was done inside the submission period. There are two groups of work.

## 1. Live demo rebuild (2026-12-07 ~ 2026-12-11, 24 commits)

The public page became the real Agent Hub screens running on sample data, in English by
default with an EN/KO switch. Key commits:

- `0b0995d` (2026-12-10) — replaced the public demo page with the new Agent Hub version
- `115ddd7` (2026-12-10) — entry page is now a live demo that works on sample data
  (`library-search`), no backend
- `61e98f6` (2026-12-11) — English-first UI with the EN / KO language toggle
- `cc03ca5` (2026-12-10) — removed external web-font imports
- `1f452e9`, `4db7db1`, `496c60f`, `8950829`, `81319bf` (2026-12-10) — runner panel,
  radio ordering, modal and coverage-bar fixes
- `d116fdb`, `b1536d0`, `dbf17f0`, `5fd7223`, `caf64b2`, `55b17bd`, `86089ea`, `aac772c`
  (2026-12-11) — translation rules, observer re-registration, asset version bumps, removal
  of the temporary preview page

`git log --since=2026-11-11 --oneline | wc -l` = 24.

## 2. Agentic web layer (2026-12-16 ~ 2026-12-21, on top of `aac772c`)

The demo is now a conforming open agentic website (MVP Profile 0.3, checked against
`cognizant-ai-labs/agentic-web` `main@5aa9057`): the visitor talks to the workspace in
their own browser with their own key, and other agent sites can call this site's network.

Added:

- `agent_hub.hocon` → `agent_hub.network.json` — 5 agents (`hub_desk` front; `pm_desk`,
  `infra_desk`, `qa_desk`, `ops_desk` specialists) and CRUSE v1. The roles of the demo's
  AI team become the network's agents.
- `agent-manifest.json` — default router OpenRouter (`https://openrouter.ai/api/v1`) with
  the free model `google/gemma-4-31b-it:free`; `allowed_peers` = Agent Customs; 13 site
  actions. `links.json`, `agent-mcp.json`, `.well-known/nsdeploy*.json`.
- `site-actions.js` — 13 website actions: 8 reads (`get_workspace_state`, `list_cards`,
  `get_card`, `get_role_profile`, `get_qa_report`, `get_reports`, `get_radio`,
  `get_runner_settings`), 3 reversible writes (`set_card_status`, `set_runner`,
  `toggle_checklist_item`), 2 irreversible (`register_brief`, `post_radio_message`).
- `js/page-api.js` + `js/workspace-view.js` — the page object the actions wrap. It calls
  the page's own data layer (`window.AHMock`), passes strings through `AHI18N.t`, and asks
  the page to repaint (`window.AHPage.refresh`). Tools change the kanban beside the chat.
- `site.js` — boots the runtime, the greeting, and this page's confirmation dialogs for
  the two irreversible actions (readable details + the exact call; refusals open no dialog).
- `css/assistant.css` — assistant section and dark palette for `#agent-app`.
- `bridge/bridge-actions.js` + `scripts/export-demo-snapshot.mjs` +
  `data/workspace.snapshot.json` — four public sample-data reads shared with every site
  (`callerOrigins: "*"`): `get_workspace_state`, `list_cards`, `get_card`,
  `get_role_profile`. No write is shared.
- `runtime/` — the skill's browser runtime, copied unchanged.
- `tests/*.test.mjs` — Node tests: network/manifest checks, the 13 actions, write
  refusals, irreversible dialogs and consent card, bridge shares, snapshot freshness
  (`node --test "tests/*.test.mjs"`).
- `index.html`, `js/app-live.js`, `js/i18n.js`, `README.md`, `README.ko.md` — assistant
  mount (`#agent-app`, `data-i18n-skip`), sidebar anchor, Agent Customs link, `og:` meta,
  `window.AHPage`, dictionary entries, and the README sections for running and limits.

Peer: Agent Customs (`https://montbaga.github.io/agent-customs/agent_customs`), called
after visitor consent before another agent network is trusted as a teammate.

Pushed to `master` (GitHub Pages) on 2026-12-21, on top of `aac772c`.

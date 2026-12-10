/* mock-api.js — 백엔드 없이 도는 가상 API
   local/app.py 가 제공하던 /api/* 응답을 브라우저 메모리에서 흉내 냅니다.
   새로고침하면 처음 상태로 돌아갑니다. */
(function (global) {
  "use strict";

  var SRC = global.AH_DATA || {};
  var state = clone(SRC);
  var msgSeq = 0;

  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  function nowStr() {
    var d = new Date();
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) +
      " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }
  function nowClock() {
    var d = new Date();
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return p(d.getHours()) + ":" + p(d.getMinutes());
  }
  function today() { return nowStr().slice(0, 10); }

  function runnerName(key) {
    var m = state.models[key];
    return m ? m.label : (key || "—");
  }
  function execFor(card) {
    if (!card) return null;
    var override = state.runnerSettings.tasks[card.id];
    var base = override || state.runnerSettings.roles[card.assignee] || null;
    if (!base) return null;
    return { runner: base.runner, runnerLabel: runnerName(base.runner), model: base.model || "", override: !!override };
  }
  function agentOf(role) {
    for (var i = 0; i < state.agents.length; i++) if (state.agents[i].role === role) return state.agents[i];
    return null;
  }

  function pushActivity(role, text, ts) {
    state.activities.unshift({ date: today(), role: role, ts: ts || nowClock(), text: text });
  }

  function nextCardId(seq) {
    var d = new Date();
    var md = ("0" + (d.getMonth() + 1)).slice(-2) + ("0" + d.getDate()).slice(-2);
    return "K-" + md + "-" + seq;
  }

  function createCards(payload) {
    var mode = payload.mode || "pm";
    var title = (payload.title || "").trim() || "새 업무";
    var body = (payload.body || "").trim();
    var prio = payload.priority || "보통";
    var created = nowStr();
    var createdCards = [];
    var seq = 40 + state.cards.length;
    var rootId = nextCardId(seq);

    if (mode === "pm") {
      var root = {
        id: rootId, title: "지시서 분해: " + title, assignee: "pm", status: "done",
        created: created, priority: prio, root: true, command: true,
        description: body, steps: [
          { text: "지시서 요구 추출", done: true },
          { text: "담당 역할 배정", done: true }
        ],
        logs: [{ ts: created.slice(11), role: "pm", text: "지시서를 카드 2장으로 나눴습니다" }]
      };
      var devId = nextCardId(seq + 1);
      var qaId = nextCardId(seq + 2);
      var dev = {
        id: devId, title: title, assignee: "dev", status: "ready", created: created, priority: prio,
        description: body, steps: [
          { text: "요구 확인", done: false },
          { text: "구현과 회귀 테스트", done: false }
        ], logs: []
      };
      var qa = {
        id: qaId, title: title + " — 검증", assignee: "qa", status: "ready", created: created, priority: prio,
        description: "구현이 끝나면 자동 테스트와 체크리스트로 검증합니다.", steps: [{ text: "자동 테스트 실행", done: false }], logs: []
      };
      createdCards = [root, dev, qa];
      state.pmCommands.unshift({
        id: rootId, title: title, created_by: "user", status: "running", created: created,
        children: [
          { id: devId, title: title, assignee: "dev", status: "ready" },
          { id: qaId, title: title + " — 검증", assignee: "qa", status: "ready" }
        ]
      });
      state.coral.unshift({
        thread: rootId, threadName: rootId + " " + title, ts: created, agent: "pm",
        content: "FYI: 지시서 도착 — 카드 2장으로 나눠 dev와 qa에 배정했습니다. " + body.slice(0, 80)
      });
      state.activities.unshift({ date: today(), role: "pm", ts: created.slice(11), text: "새 지시서 '" + title + "' → 카드 2장 배정" });
    } else {
      var c = {
        id: rootId, title: title, assignee: mode, status: "ready", created: created, priority: prio,
        description: body, steps: [{ text: "요구 확인", done: false }, { text: "작업과 검증", done: false }], logs: []
      };
      createdCards = [c];
      state.coral.unshift({
        thread: rootId, threadName: rootId + " " + title, ts: created, agent: "ops",
        content: "FYI: 지시서 도착 — " + mode.toUpperCase() + "에 바로 배정했습니다. " + body.slice(0, 80)
      });
      state.activities.unshift({ date: today(), role: "ops", ts: created.slice(11), text: "새 지시서 '" + title + "' → " + mode + " 배정" });
    }

    createdCards.forEach(function (c) { state.cards.unshift(c); });
    return createdCards;
  }

  function cronOutput(id, run) {
    var key = id + "/" + run;
    if (state.cronOutputs[key]) {
      return { id: id, run: run, ts: run.replace(/\.md$/, "").replace(/-(\d{2})(\d{2})$/, " $1:$2"), text: state.cronOutputs[key] };
    }
    return { error: "이 실행의 결과 문서가 없습니다." };
  }

  function route(path, opts) {
    var u = String(path);
    var q = {};
    var qi = u.indexOf("?");
    if (qi >= 0) {
      u.slice(qi + 1).split("&").forEach(function (kv) {
        var p = kv.split("=");
        if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || "");
      });
      u = u.slice(0, qi);
    }
    var method = (opts && opts.method) || "GET";
    var body = (opts && opts.body) || null;

    if (method === "POST") {
      if (u === "/api/kanban") return { ok: true, cards: createCards(body || {}) };
      if (u === "/api/coral") {
        var msg = {
          thread: body.thread, threadName: body.threadName || body.thread,
          ts: nowStr(), agent: "user", content: body.text, mentions: body.agents || [],
          seq: ++msgSeq
        };
        state.coral.unshift(msg);
        return { ok: true, message: msg };
      }
      if (u === "/api/coral-reply") {
        var role = body.role || "pm";
        var pool = (state.replies[role] || state.replies.pm);
        var reply = {
          thread: body.thread, threadName: body.threadName || body.thread,
          ts: nowStr(), agent: role, content: pool[Math.floor(Math.random() * pool.length)],
          seq: ++msgSeq
        };
        state.coral.unshift(reply);
        return { ok: true, message: reply };
      }
      if (u === "/api/card-status") {
        for (var i = 0; i < state.cards.length; i++) {
          if (state.cards[i].id === body.id) {
            var c = state.cards[i];
            var from = c.status;
            c.status = body.status;
            c.logs = c.logs || [];
            c.logs.push({ ts: nowClock(), role: c.assignee, text: "상태 변경 " + from + " → " + body.status + " (데모 조작)" });
            pushActivity(c.assignee, c.id + " 상태 " + from + " → " + body.status);
            if (body.status === "done" && !c.report) {
              c.report = {
                summary: "카드가 완료 처리됐습니다. 변경 파일과 테스트 결과는 데모 데이터입니다.",
                files: [], test: { cmd: state.project.testCommand, exit: 0, time: "0.44초", passed: 5, total: 5 },
                cards: [c.id]
              };
            }
            return { ok: true, card: c };
          }
        }
        return { error: "카드를 찾지 못했습니다." };
      }
      if (u === "/api/qa-checklist") { state.qaChecklist = body; return { ok: true, saved: "qa_checklist.json" }; }
      if (u === "/api/dev-snippets") { state.devSnippets = body; return { ok: true, saved: "dev_snippets.json" }; }
      if (u === "/api/infra-resources") { state.infraResources = body; return { ok: true, saved: "infra_resources.json" }; }
      if (u === "/api/ops-briefing") { state.opsBriefing = body; return { ok: true, saved: "ops_briefing.json" }; }
      if (u === "/api/runner-settings") {
        var g = body.group, k = body.key, v = body.value;
        if (g === "roles") state.runnerSettings.roles[k] = v;
        else if (g === "tasks") {
          if (v) state.runnerSettings.tasks[k] = v; else delete state.runnerSettings.tasks[k];
        } else if (g === "sessions") {
          if (v) state.runnerSettings.sessions[k] = v; else delete state.runnerSettings.sessions[k];
        }
        return { settings: state.runnerSettings };
      }
      if (u === "/api/reset") { state = clone(SRC); return { ok: true }; }
      return { error: "알 수 없는 요청입니다." };
    }

    switch (u) {
      case "/api/kanban": return state.cards;
      case "/api/agents": return state.agents;
      case "/api/coral": return state.coral;
      case "/api/activities": return state.activities;
      case "/api/pm-commands": return state.pmCommands;
      case "/api/dev-snippets": return state.devSnippets;
      case "/api/dev-bugs": return state.devBugs;
      case "/api/infra-status": return state.infraStatus;
      case "/api/infra-resources": return state.infraResources;
      case "/api/qa-checklist": return state.qaChecklist;
      case "/api/qa-coverage": return state.qaCoverage;
      case "/api/qa-eval": return state.qaEval;
      case "/api/infrastructure": return state.infrastructure;
      case "/api/ops-briefing": return state.opsBriefing;
      case "/api/cron": return state.cron;
      case "/api/cron-output": return cronOutput(q.id, q.run);
      case "/api/env-tree": return state.envTree;
      case "/api/runner-settings": return state.runnerSettings;
      case "/api/runner-overview":
        return {
          agentHub: { state: "connected", models: state.models, sessions: state.sessions },
          settings: state.runnerSettings
        };
      case "/api/runner-session": {
        var sid = state.runnerSettings.sessions[q.task];
        if (!sid) return { state: "unlinked" };
        for (var s = 0; s < state.sessions.length; s++) {
          if (state.sessions[s].id === sid) {
            var se = state.sessions[s];
            return {
              state: "connected", status: se.status, runner: se.runner,
              model: se.model, lastStatus: se.status === "done" ? "success" : (se.status === "running" ? "running" : "ready"),
              last: se.last
            };
          }
        }
        return { state: "unlinked" };
      }
      default: return { error: "알 수 없는 경로입니다.", path: u };
    }
  }

  global.AHMock = {
    request: function (path, opts) {
      return wait(rnd(50, 140)).then(function () { return route(path, opts); });
    },
    get: function (path) { return this.request(path); },
    post: function (path, body) { return this.request(path, { method: "POST", body: body }); },
    reset: function () { state = clone(SRC); },
    state: function () { return state; },
    agentOf: agentOf,
    execFor: execFor,
    runnerName: runnerName,
    nowStr: nowStr,
    today: today
  };
})(window);

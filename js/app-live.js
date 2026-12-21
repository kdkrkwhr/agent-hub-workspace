/* app-live.js — Agent Hub 라이브 데모 UI
   local/index.html 의 화면 구성과 동선을 그대로 따르되, 데이터는 js/mock-api.js 에서 받습니다.
   서버·파일·계정을 건드리지 않는 읽기/체험용 화면입니다. */
(function () {
  "use strict";

  var api = window.AHMock;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var ROLES = ["pm", "dev", "infra", "qa", "ops"];
  var ROLE_LABEL = { pm: "PM", dev: "Dev", infra: "Infra", qa: "QA", ops: "Ops" };
  var ROLE_EMOJI = { pm: "🧄", dev: "🧅", infra: "🥬", qa: "🥗", ops: "🍄" };
  var TITLES = {
    dashboard: ["팀 현황", "다섯 역할의 AI가 나눠 일하는 모습을 한눈에"],
    pm: ["🧄 PM", "지시서 분해 · 배정 · 로드맵"],
    dev: ["🧅 Dev", "구현 · 회귀 테스트 · 스니펫"],
    infra: ["🥬 Infra", "테스트 러너 · 상태 · 리소스"],
    qa: ["🥗 QA", "체크리스트 · 커버리지 · 점수"],
    ops: ["🍄 Ops", "브리핑 · 보고서 · cron"],
    coral: ["📡 에이전트 통신", "에이전트끼리 주고받은 무전과 지시서"],
    timeline: ["🗓️ 타임라인", "다섯 역할의 기록을 한 줄기로"]
  };
  var STATUS_LABEL = { done: "✅ 완료", running: "🔄 진행", ready: "⏳ 대기", blocked: "⛔ 보류", archived: "📦 보관" };

  var ui = {
    tab: "dashboard",
    filters: {
      pm: { status: "all", q: "" }, dev: { status: "all", q: "" }, infra: { status: "all", q: "" },
      qa: { status: "all", q: "" }, ops: { status: "all", q: "" }
    },
    coralFilter: "all",
    coralThread: "",
    recipients: ["qa"],
    rolePick: "pm",
    taskPick: ""
  };

  var store = {
    cards: [], agents: [], coral: [], activities: [], pmCommands: [], snippets: [], bugs: [],
    infraStatus: [], infraRes: {}, infrastructure: {}, envTree: { roots: [] },
    checklist: [], coverage: {}, qaEval: {}, briefing: {}, cron: [],
    settings: { roles: {}, tasks: {}, sessions: {} }, models: {}, sessions: []
  };

  /* ── 유틸 ───────────────────────────────────────────── */
  function esc(s) {
    return String(s === null || s === undefined ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function clip(s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function badge(role) {
    return '<span class="badge ' + (role || "unknown") + '">' + esc((ROLE_LABEL[role] || role || "?").toUpperCase()) + "</span>";
  }
  function statusLabel(s) { return STATUS_LABEL[s] || s || "—"; }
  function statusClass(s) { return "st-" + (s || "ready"); }
  function roleName(role) {
    var a = api.agentOf(role);
    return a ? a.name : (ROLE_LABEL[role] || role);
  }
  function toast(msg) {
    var t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove("show"); }, 2400);
  }
  function setText(id, v) { var e = document.getElementById(id); if (e) e.textContent = v; }

  /* ── 미니 마크다운 ──────────────────────────────────── */
  function mdInline(s) {
    return s.replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }
  function mdToHtml(md) {
    var lines = esc(md || "").split(/\r?\n/);
    var html = "", inCode = false, inList = false, para = [];
    function flushPara() { if (para.length) { html += "<p>" + mdInline(para.join(" ")) + "</p>"; para = []; } }
    function flushList() { if (inList) { html += "</ul>"; inList = false; } }
    lines.forEach(function (ln) {
      var t = ln.trim();
      if (/^```/.test(t)) { flushPara(); flushList(); html += inCode ? "</pre>" : '<pre class="md-pre">'; inCode = !inCode; return; }
      if (inCode) { html += ln + "\n"; return; }
      if (t === "") { flushPara(); flushList(); return; }
      if (/^---+$/.test(t)) { flushPara(); flushList(); html += "<hr>"; return; }
      var h = t.match(/^(#{1,4})\s+(.*)$/);
      if (h) { flushPara(); flushList(); html += "<h" + h[1].length + ">" + mdInline(h[2]) + "</h" + h[1].length + ">"; return; }
      var li = t.match(/^[-*]\s+(.*)$/);
      if (li) { flushPara(); if (!inList) { html += "<ul>"; inList = true; } html += "<li>" + mdInline(li[1]) + "</li>"; return; }
      if (/^\|/.test(t)) {
        flushPara(); flushList();
        if (/^\|[\s:\-|]+\|$/.test(t)) return;
        var cells = t.replace(/^\||\|$/g, "").split("|").map(function (x) { return x.trim(); });
        html += '<div class="md-row">' + cells.map(function (x) { return "<span>" + mdInline(x) + "</span>"; }).join("") + "</div>";
        return;
      }
      para.push(t);
    });
    flushPara(); flushList(); if (inCode) html += "</pre>";
    return html;
  }

  /* ── 모달 ───────────────────────────────────────────── */
  function openModal(title, html) {
    setText("modal-title", title);
    $("#modal-body").innerHTML = html;
    $("#modal").style.display = "flex";
  }
  function closeModal() { $("#modal").style.display = "none"; }
  function openTaskModal() { $("#task-modal").style.display = "flex"; $("#tf-title").focus(); }
  function closeTaskModal() { $("#task-modal").style.display = "none"; }

  /* ── 탭 ─────────────────────────────────────────────── */
  function switchTab(name) {
    if (!TITLES[name]) name = "dashboard";
    ui.tab = name;
    $$(".navbtn").forEach(function (b) { b.classList.toggle("active", b.dataset.role === name); });
    $$(".view").forEach(function (v) { v.classList.toggle("active", v.id === "view-" + name); });
    setText("page-title", TITLES[name][0]);
    setText("page-desc", TITLES[name][1]);
    closeModal();
    closeTaskModal();
    if (location.hash !== "#" + name) {
      try { history.replaceState(null, "", "#" + name); } catch (e) { location.hash = name; }
    }
    $(".main").scrollTop = 0;
  }

  /* ── 데이터 로드 ────────────────────────────────────── */
  function get(path) { return api.get(path); }
  function post(path, body) { return api.post(path, body); }

  function load() {
    return Promise.all([
      get("/api/kanban"), get("/api/agents"), get("/api/coral"), get("/api/activities"),
      get("/api/pm-commands"), get("/api/dev-snippets"), get("/api/dev-bugs"),
      get("/api/infra-status"), get("/api/infra-resources"), get("/api/qa-checklist"),
      get("/api/qa-coverage"), get("/api/qa-eval"), get("/api/infrastructure"),
      get("/api/ops-briefing"), get("/api/cron"), get("/api/env-tree"),
      get("/api/runner-overview")
    ]).then(function (r) {
      store.cards = r[0]; store.agents = r[1]; store.coral = r[2]; store.activities = r[3];
      store.pmCommands = r[4]; store.snippets = r[5]; store.bugs = r[6];
      store.infraStatus = r[7]; store.infraRes = r[8]; store.checklist = r[9];
      store.coverage = r[10]; store.qaEval = r[11]; store.infrastructure = r[12];
      store.briefing = r[13]; store.cron = r[14]; store.envTree = r[15];
      store.settings = r[16].settings; store.models = r[16].agentHub.models; store.sessions = r[16].agentHub.sessions;
      renderAll();
    }).catch(function (e) {
      console.error(e);
      toast("데모 데이터를 불러오지 못했어요");
    });
  }

  /* ── 현황 숫자 ──────────────────────────────────────── */
  function renderStats() {
    var open = store.cards.filter(function (c) { return c.status !== "done"; }).length;
    var done = store.cards.filter(function (c) { return c.status === "done"; }).length;
    var cov = store.coverage || {};
    var pct = cov.total ? Math.round(cov.passed / cov.total * 100) : 0;
    setText("k-count", String(open));
    setText("d-count", String(done));
    setText("c-count", String(store.coral.length));
    setText("q-count", pct + "%");
  }

  /* ── 인프라 밴드 ────────────────────────────────────── */
  function renderInfraBand() {
    var el = $("#infra-band");
    if (!el) return;
    var d = store.infrastructure || {};
    var items = [
      { key: "project_root", label: "PROJECT" },
      { key: "e2e_root", label: "E2E" },
      { key: "hermes_home", label: "HERMES" }
    ];
    el.innerHTML = '<div class="infra-band-title">🔧 인프라 라이브 모니터 · 가상 데이터</div>' +
      items.map(function (it) {
        var x = d[it.key] || {};
        var ok = !!x.exists && x.branch !== null;
        var sub = x.branch ? "branch " + x.branch : (x.exists ? "non-git" : "경로 없음");
        if (it.key === "e2e_root" && x.reports_count !== undefined) sub += " · reports " + x.reports_count;
        return '<div class="infra-root' + (ok ? "" : " bad") + '">' +
          '<span class="ir-dot"></span><span class="ir-label">' + it.label + "</span>" +
          '<span class="ir-path">' + esc(x.path || "—") + "</span>" +
          '<span class="ir-status">' + esc(sub) + "</span></div>";
      }).join("");
  }

  /* ── 봇 로스터 ──────────────────────────────────────── */
  function renderRoster() {
    var box = $("#roster");
    if (!box) return;
    box.innerHTML = store.agents.map(function (a) {
      var ex = api.execFor({ id: "", assignee: a.role });
      return '<div class="acard compact" data-role-card="' + a.role + '" tabindex="0" role="button" aria-label="' + esc(a.name) + ' 소개">' +
        '<div class="role-line">' + badge(a.role) + '<span class="nm">' + esc(a.name) + "</span></div>" +
        '<div class="id">' + esc(a.identity) + "</div>" +
        '<div class="chips">' +
          '<span class="chip"><span class="k">runner</span> ' + esc(ex ? ex.runnerLabel : "—") + "</span>" +
          '<span class="chip"><span class="k">model</span> ' + esc((ex && ex.model) || "기본") + "</span>" +
        "</div></div>";
    }).join("");
  }

  function openRoleModal(role) {
    var a = api.agentOf(role);
    if (!a) return;
    var ex = api.execFor({ id: "", assignee: role });
    var recent = store.cards.filter(function (c) { return c.assignee === role; }).slice(0, 4);
    var threads = store.coral.filter(function (m) { return m.agent === role; }).slice(0, 3);
    var html =
      '<div class="cm-top">' + badge(role) + '<b>' + esc(a.name) + "</b>" +
        '<span class="chip"><span class="k">runner</span> ' + esc(ex ? ex.runnerLabel : "—") + "</span>" +
        '<span class="chip"><span class="k">model</span> ' + esc((ex && ex.model) || "실행기 기본") + "</span></div>" +
      "<p>" + esc(a.intro) + "</p>" +
      "<h4>말투</h4><p>" + esc(a.tone) + "</p>" +
      "<h4>맡는 일</h4><ul>" + a.duties.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
      "<h4>기본 실행기</h4>" +
      '<div class="cm-grid">' +
        '<div class="cm-cell"><div class="k">실행기</div><div class="v">' + esc(ex ? ex.runnerLabel : "—") + "</div></div>" +
        '<div class="cm-cell"><div class="k">모델</div><div class="v">' + esc((ex && ex.model) || "실행기 기본") + "</div></div>" +
        '<div class="cm-cell"><div class="k">폴백</div><div class="v">' + esc(a.fallback || "—") + "</div></div>" +
      "</div>" +
      "<h4>최근 카드</h4>" +
      (recent.length ? recent.map(function (c) {
        return '<div class="cm-log"><b>' + esc(c.id) + "</b> · " + esc(c.title) + " · " + statusLabel(c.status) + "</div>";
      }).join("") : '<p class="t-muted">최근 카드가 없습니다.</p>') +
      "<h4>최근 무전</h4>" +
      (threads.length ? threads.map(function (m) {
        return '<div class="cm-log"><b>' + esc(m.ts) + "</b> · " + esc(clip(m.content, 110)) + "</div>";
      }).join("") : '<p class="t-muted">최근 무전이 없습니다.</p>');
    openModal(a.emoji + " " + a.name + " · " + ROLE_LABEL[role], html);
  }

  /* ── 연결 / 헬스 ────────────────────────────────────── */
  function renderHealth() {
    var el = $("#health");
    if (!el) return;
    el.innerHTML = store.infraStatus.map(function (s) {
      return '<div class="health-item"><span class="dot ' + esc(s.state) + '"></span>' +
        '<span class="nm">' + esc(s.name) + "</span>" +
        '<span class="note">' + esc(s.note || "") + "</span></div>";
    }).join("");
  }

  /* ── 환경맵 ─────────────────────────────────────────── */
  function treeLines(node, prefix, isLast, isRoot) {
    var parts = [];
    if (!isRoot) {
      parts.push(prefix + (isLast ? "└─ " : "├─ ") + esc(node.name) +
        (node.type === "dir" && node.children && node.children.length ? "/" : ""));
    } else {
      parts.push(prefix + esc(node.name) + (node.type === "dir" ? "/" : ""));
    }
    if (node.children && node.children.length) {
      var cp = isRoot ? "" : prefix + (isLast ? "   " : "│  ");
      node.children.forEach(function (ch, i) {
        parts = parts.concat(treeLines(ch, cp, i === node.children.length - 1, false));
      });
    }
    return parts;
  }
  function renderEnvTree() {
    var el = $("#env-tree");
    if (!el) return;
    var roots = (store.envTree && store.envTree.roots) || [];
    el.innerHTML = roots.map(function (n) {
      var rows = [];
      if (n.secret) rows = ["(비밀 — 내용 비노출)"];
      else if (n.exists && n.tree) rows = treeLines(n.tree, "", true, true);
      else rows = ["경로 없음"];
      return '<div class="env-block">' +
        '<div class="env-row"><span class="dot ' + (n.exists ? "ok" : "bad") + '"></span>' +
        '<code class="env-path">' + esc(n.label) + "</code>" +
        '<span class="env-desc">' + esc(n.desc || "") + "</span>" +
        (n.secret ? '<span class="env-tag">⚠️ 비노출</span>' : "") + "</div>" +
        '<pre class="env-tree-block">' + rows.join("\n") + "</pre></div>";
    }).join("");
    var warn = $("#envmap-warn");
    if (warn) warn.innerHTML = "⚠️ <b>.env.local</b> 은 절대 Git에 커밋하지 마세요. 노출되면 키 로테이션이 필요합니다.";
  }

  /* ── 칸반 ───────────────────────────────────────────── */
  function cardRow(c) {
    var ex = api.execFor(c);
    var steps = c.steps || [];
    var doneSteps = steps.filter(function (s) { return s.done; }).length;
    return '<button type="button" class="kcard-row" data-card="' + esc(c.id) + '">' +
      '<span class="status ' + statusClass(c.status) + '">' + statusLabel(c.status) + "</span>" +
      '<span class="k-main"><span class="k-title">' + esc(c.title) + "</span>" +
        '<span class="k-meta">' + badge(c.assignee) +
          '<span class="k-id">' + esc(c.id) + "</span>" +
          "<span>" + esc(c.created || "") + "</span>" +
          (steps.length ? "<span>단계 " + doneSteps + "/" + steps.length + "</span>" : "") +
        "</span></span>" +
      '<span class="k-right">' +
        (c.priority && c.priority !== "보통" ? '<span class="prio ' + esc(c.priority) + '">' + esc(c.priority) + "</span>" : "") +
        (ex ? '<span class="exec">' + esc(ex.runnerLabel) + " · " + esc(ex.model || "기본") + (ex.override ? " *" : "") + "</span>" : "") +
        '<span class="date">' + esc((c.created || "").slice(5, 10)) + "</span>" +
      "</span></button>";
  }

  function filterBar(role) {
    var box = $('.filters[data-filters="' + role + '"]');
    if (!box || box.dataset.built === "1") return;
    box.dataset.built = "1";
    var chips = [
      ["all", "전체"], ["running", "🔄 진행"], ["ready", "⏳ 대기"], ["blocked", "⛔ 보류"], ["done", "✅ 완료"]
    ];
    box.innerHTML = '<input type="text" class="kanban-search" data-role="' + role + '" placeholder="🔍 카드 검색 (제목·ID)" value="' + esc(ui.filters[role].q) + '" />' +
      '<div class="status-chips" data-role="' + role + '">' +
      chips.map(function (c) {
        return '<button type="button" class="chip-btn' + (ui.filters[role].status === c[0] ? " active" : "") + '" data-status="' + c[0] + '">' + c[1] + "</button>";
      }).join("") + "</div>";
    $("input", box).addEventListener("input", function (e) {
      ui.filters[role].q = e.target.value.trim();
      renderRoleKanban(role);
    });
    $$(".chip-btn", box).forEach(function (b) {
      b.addEventListener("click", function () {
        ui.filters[role].status = b.dataset.status;
        $$(".chip-btn", box).forEach(function (x) { x.classList.toggle("active", x === b); });
        renderRoleKanban(role);
      });
    });
  }

  function renderRoleKanban(role) {
    var box = document.getElementById(role + "-kanban-list");
    if (!box) return;
    var f = ui.filters[role];
    var rows = store.cards.filter(function (c) {
      if (c.assignee !== role) return false;
      if (f.status !== "all" && c.status !== f.status) return false;
      if (f.q) {
        var hay = (c.title + " " + c.id + " " + (c.description || "")).toLowerCase();
        if (hay.indexOf(f.q.toLowerCase()) < 0) return false;
      }
      return true;
    });
    box.innerHTML = rows.length ? rows.map(cardRow).join("") : '<div class="empty">조건에 맞는 카드가 없습니다.</div>';
    var cnt = document.getElementById(role + "-card-count");
    if (cnt) cnt.textContent = rows.length + "장" + (f.status !== "all" || f.q ? " (필터)" : "");
  }

  function renderAllKanban() {
    ROLES.forEach(function (r) { filterBar(r); renderRoleKanban(r); });
  }

  /* ── 카드 상세 ──────────────────────────────────────── */
  function openCard(id) {
    var c = null;
    for (var i = 0; i < store.cards.length; i++) if (store.cards[i].id === id) c = store.cards[i];
    if (!c) return;
    var ex = api.execFor(c);
    var steps = c.steps || [];
    var rep = c.report;
    var html = "";

    html += '<div class="cm-top"><span class="status-pill ' + statusClass(c.status) + '">' +
      statusLabel(c.status) + "</span>" + badge(c.assignee) +
      (c.root ? '<span class="chip"><span class="k">지시서</span> 루트 카드</span>' : "") +
      (c.priority && c.priority !== "보통" ? '<span class="prio ' + esc(c.priority) + '">' + esc(c.priority) + "</span>" : "") + "</div>";

    html += '<div class="cm-grid">' +
      '<div class="cm-cell"><div class="k">카드 ID</div><div class="v mono">' + esc(c.id) + "</div></div>" +
      '<div class="cm-cell"><div class="k">담당</div><div class="v">' + badge(c.assignee) + esc(roleName(c.assignee)) + "</div></div>" +
      '<div class="cm-cell"><div class="k">등록</div><div class="v">' + esc(c.created || "—") + "</div></div>" +
      '<div class="cm-cell"><div class="k">실행기</div><div class="v">' + esc(ex ? ex.runnerLabel : "미지정") + (ex ? " · " + esc(ex.model || "기본") : "") + "</div></div>" +
      "</div>";

    if (c.description) html += "<h4>지시 내용</h4><p>" + esc(c.description) + "</p>";

    if (steps.length) {
      html += "<h4>단계 " + steps.filter(function (s) { return s.done; }).length + "/" + steps.length + "</h4><ul class=\"cm-steps\">" +
        steps.map(function (s) {
          return '<li><span class="st-ic">' + (s.done ? "✅" : "○") + "</span><span>" + esc(s.text) + "</span></li>";
        }).join("") + "</ul>";
    }

    if ((c.logs || []).length) {
      html += "<h4>진행 로그</h4>" + c.logs.map(function (l) {
        return '<div class="cm-log"><b>' + esc(l.ts) + "</b> " + badge(l.role) + " " + esc(l.text) + "</div>";
      }).join("");
    }

    if (rep) {
      html += "<h4>결과 보고서</h4><p>" + esc(rep.summary || "") + "</p>";
      if (rep.changes && rep.changes.length) {
        html += rep.changes.map(function (ch) {
          return '<div class="diff"><div class="before"><span class="cap">변경 전</span>' + esc(ch.before) +
            '</div><div class="after"><span class="cap">확인된 결과</span>' + esc(ch.after) + "</div></div>";
        }).join("");
      }
      if (rep.files && rep.files.length) {
        html += '<h4 style="margin-top:12px">변경 파일 ' + rep.files.length + "건</h4><ul class=\"filelist\">" +
          rep.files.map(function (f) {
            var cls = f.type === "추가" ? "a" : (f.type === "삭제" ? "d" : "m");
            return '<li><span class="tag ' + cls + '">' + esc(f.type) + "</span>" + esc(f.path) + "</li>";
          }).join("") + "</ul>";
      }
      if (rep.test) {
        html += "<h4>실행한 테스트</h4>" +
          '<div class="testbox">' + esc(rep.test.cmd) + "</div>" +
          '<div class="testline">종료 코드 <b>' + esc(rep.test.exit) + "</b> · " + esc(rep.test.time) +
          (rep.test.passed !== undefined ? " · " + rep.test.passed + "/" + rep.test.total + " 통과" : "") + "</div>";
      }
      if (rep.machine) {
        html += '<div class="cm-grid" style="margin-top:12px">' +
          '<div class="cm-cell"><div class="k">실행</div><div class="v">' + esc(rep.machine.runner) + " · " + esc(rep.machine.model) + "</div></div>" +
          '<div class="cm-cell"><div class="k">소요</div><div class="v">' + esc(rep.machine.duration) + "</div></div>" +
          '<div class="cm-cell"><div class="k">턴</div><div class="v">' + esc(rep.machine.turns) + "</div></div></div>";
      }
      if (rep.cards && rep.cards.length) {
        html += "<h4>묶인 카드</h4><p>" + rep.cards.map(function (id) {
          return '<span class="chip">' + esc(id) + "</span>";
        }).join(" ") + "</p>";
      }
    } else {
      html += '<p class="t-muted" style="margin-top:14px">아직 결과 보고서가 없습니다. 완료 처리하면 보고서 자리가 채워집니다.</p>';
    }

    var acts = [];
    if (c.status === "ready") acts.push(["running", "🔄 진행 시작"]);
    if (c.status === "running") acts.push(["done", "✅ 완료 처리"]);
    if (c.status === "blocked") acts.push(["running", "↩ 다시 열기"]);
    if (c.status === "done") acts.push(["running", "↩ 다시 열기"]);
    if (c.status !== "blocked") acts.push(["blocked", "⛔ 보류"]);
    html += '<div class="cm-actions">' + acts.map(function (a) {
      return '<button type="button" class="' + (a[0] === "done" ? "mini-act" : "mini-ghost") +
        '" data-card-status="' + a[0] + '" data-card-id="' + esc(c.id) + '">' + a[1] + "</button>";
    }).join("") + '<span class="t-muted" style="align-self:center">상태 변경은 이 데모 안에서만 반영됩니다</span></div>';

    openModal("📋 " + c.title, html);
  }

  /* ── PM 현황 / 명령→카드 ────────────────────────────── */
  function renderPmOverview() {
    var kb = store.cards;
    var total = kb.length || 1;
    var order = ["running", "ready", "blocked", "done"];
    var byStatus = {};
    kb.forEach(function (c) { byStatus[c.status] = (byStatus[c.status] || 0) + 1; });

    var sEl = $("#pm-status-dist");
    if (sEl) {
      sEl.innerHTML = '<div class="pagedesc" style="font-weight:700;margin-bottom:8px">🗂️ 상태별 분포 (' + kb.length + "건)</div>" +
        order.filter(function (k) { return byStatus[k]; }).map(function (k) {
          var n = byStatus[k];
          var pct = Math.round(n / total * 100);
          var col = k === "blocked" ? "var(--qa)" : (k === "done" ? "var(--dev)" : (k === "running" ? "var(--accent2)" : "var(--muted)"));
          return '<div class="mbar"><span>' + statusLabel(k) + '</span><div class="bar"><div class="fill" style="width:' + pct + "%;background:" + col + '"></div></div><b>' + n + "</b></div>";
        }).join("");
    }

    var rEl = $("#pm-role-load");
    if (rEl) {
      var byRole = {};
      ROLES.forEach(function (r) { byRole[r] = 0; });
      var open = kb.filter(function (c) { return c.status !== "done"; });
      open.forEach(function (c) { if (byRole[c.assignee] !== undefined) byRole[c.assignee]++; });
      var maxN = Math.max.apply(null, ROLES.map(function (r) { return byRole[r]; }).concat([1]));
      rEl.innerHTML = '<div class="pagedesc" style="font-weight:700;margin-bottom:8px">👥 담당자별 남은 카드</div>' +
        ROLES.map(function (r) {
          var n = byRole[r];
          return '<div class="mbar"><span>' + badge(r) + '</span><div class="bar"><div class="fill" style="width:' +
            Math.round(n / maxN * 100) + '%"></div></div><b>' + n + "</b></div>";
        }).join("");
    }

    var bEl = $("#pm-blockers");
    if (bEl) {
      var blocked = kb.filter(function (c) { return c.status === "blocked"; });
      bEl.innerHTML = '<div class="pagedesc" style="font-weight:700;margin-bottom:8px">⛔ 블로커 (' + blocked.length + ")</div>" +
        (blocked.length ? blocked.map(function (c) {
          return '<div class="kcard-row" data-card="' + esc(c.id) + '" style="margin-bottom:8px">' +
            '<span class="status st-blocked">⛔ 보류</span>' +
            '<span class="k-main"><span class="k-title">' + esc(c.title) + '</span><span class="k-meta">' + badge(c.assignee) +
            '<span class="k-id">' + esc(c.id) + "</span></span></span><span></span></div>";
        }).join("") : '<div class="empty">블로커 없음 🎉</div>');
    }
  }

  function renderPmCommands() {
    var el = $("#pm-commands-list");
    if (!el) return;
    var rows = store.pmCommands || [];
    if (!rows.length) { el.innerHTML = '<div class="empty">명령→카드 매핑이 없습니다.</div>'; return; }
    el.innerHTML = rows.map(function (cmd) {
      var kids = cmd.children || [];
      var body = kids.length ? kids.map(function (k) {
        return '<div class="kcard-row" data-card="' + esc(k.id) + '" style="margin-bottom:6px">' +
          '<span class="status ' + statusClass(k.status) + '">' + statusLabel(k.status) + "</span>" +
          '<span class="k-main"><span class="k-title">' + esc(k.title || k.id) + '</span>' +
          '<span class="k-meta">' + badge(k.assignee) + '<span class="k-id">' + esc(k.id) + "</span></span></span><span></span></div>";
      }).join("") : '<div class="empty">파생 카드 없음</div>';
      return '<details class="item" style="margin-bottom:10px"><summary style="cursor:pointer;font-weight:700">' +
        esc(cmd.title || cmd.id) +
        ' <span class="t-muted" style="font-weight:400">· ' + esc(cmd.created_by) + " · " + esc(cmd.created || "") +
        " · 카드 " + kids.length + "개</span></summary>" +
        '<div style="margin-top:8px">' + body + "</div></details>";
    }).join("");
  }

  /* ── Dev / Infra ────────────────────────────────────── */
  function renderSnippets() {
    var el = $("#dev-snippets-list");
    if (!el) return;
    el.innerHTML = store.snippets.length ? store.snippets.map(function (s) {
      return '<div class="item"><span class="t">' + esc(s.ts) + (s.lang ? " · " + esc(s.lang) : "") +
        '</span><pre style="white-space:pre-wrap;margin:4px 0;font-family:var(--font-mono);font-size:12px">' + esc(s.code || "") + "</pre></div>";
    }).join("") : '<div class="empty">저장된 스니펫이 없습니다.</div>';
  }

  function renderBugs() {
    var el = $("#dev-bugs-list");
    if (!el) return;
    el.innerHTML = store.bugs.length ? store.bugs.map(function (b) {
      return '<div class="kcard-row" data-card="' + esc(b.id) + '">' +
        '<span class="status st-blocked">⛔ 반려</span>' +
        '<span class="k-main"><span class="k-title">' + esc(b.title) + '</span>' +
        '<span class="k-meta"><span class="k-id">' + esc(b.id) + "</span><span>" + esc(b.note || "") + "</span></span></span><span></span></div>";
    }).join("") : '<div class="empty">반려된 카드가 없습니다 🎉</div>';
  }

  function renderInfraStatus() {
    var el = $("#infra-status-list");
    if (!el) return;
    el.innerHTML = store.infraStatus.map(function (s) {
      return '<div class="item"><span class="dot ' + esc(s.state) + '"></span><b>' + esc(s.name) +
        '</b> <span class="t-muted">— ' + esc(s.note || "") + "</span></div>";
    }).join("");
  }

  function renderInfraResources() {
    var el = $("#infra-resources-list");
    if (!el) return;
    var r = store.infraRes || {};
    el.innerHTML =
      '<div class="mbar"><span>CPU</span><div class="bar"><div class="fill" style="width:' + (r.cpu || 0) + '%"></div></div><b>' + (r.cpu || 0) + "%</b></div>" +
      '<div class="mbar"><span>MEM</span><div class="bar"><div class="fill" style="width:' + (r.mem || 0) + '%"></div></div><b>' + (r.mem || 0) + "%</b></div>" +
      '<div class="mbar"><span>DISK</span><div class="bar"><div class="fill" style="width:' + (r.disk || 0) + '%"></div></div><b>' + (r.disk || 0) + "%</b></div>" +
      '<p class="t-muted" style="margin-top:10px">' + esc(r.note || "") + "</p>";
  }

  /* ── QA ─────────────────────────────────────────────── */
  function renderChecklist() {
    var el = $("#qa-checklist-list");
    if (!el) return;
    el.innerHTML = store.checklist.map(function (c) {
      return '<label class="check-item' + (c.done ? " done" : "") + '" data-check="' + esc(c.id) + '">' +
        '<input type="checkbox" ' + (c.done ? "checked" : "") + " />" +
        '<span class="ci-body"><span class="ci-text">' + esc(c.text) + '</span><span class="ci-cat">' + esc(c.cat || "") + "</span></span></label>";
    }).join("");
    var doneN = store.checklist.filter(function (c) { return c.done; }).length;
    setText("qa-checklist-count", doneN + "/" + store.checklist.length + " 완료");
  }

  function renderCoverage() {
    var cov = store.coverage || {};
    var pct = cov.total ? Math.round(cov.passed / cov.total * 100) : 0;
    var gate = cov.gate || 80;
    var pass = pct >= gate;
    var color = pass ? "var(--dev)" : "var(--qa)";

    var g = $("#qa-coverage-gate");
    if (g) {
      g.innerHTML = '<span class="chip ' + (pass ? "ok" : "bad") + '"><span class="k">커버리지</span> ' + pct +
        "% · 임계선 " + gate + "% " + (pass ? "통과 ✅" : "미달 ⚠") + "</span>" +
        '<span class="chip"><span class="k">통과</span> ' + (cov.passed || 0) + " / " + (cov.total || 0) +
        " (실패 " + (cov.failed || 0) + ")</span>";
    }
    var d = $("#qa-coverage-donut");
    if (d) {
      var r = 44, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
      d.innerHTML = '<svg viewBox="0 0 110 110" width="110" height="110">' +
        '<circle cx="55" cy="55" r="' + r + '" fill="none" stroke="var(--panel2)" stroke-width="12"/>' +
        '<circle cx="55" cy="55" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="12" ' +
        'stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 55 55)"/></svg>' +
        '<div class="donut-center" style="color:' + color + '">' + pct + '%<small>통과율</small></div>';
    }
    var t = $("#qa-coverage-trend");
    if (t) {
      var tr = cov.trend || [];
      if (tr.length) {
        var w = 240, h = 66, min = Math.min.apply(null, tr) - 5, max = 100;
        var pts = tr.map(function (v, i) {
          var x = (i / (tr.length - 1)) * (w - 14) + 7;
          var y = h - ((v - min) / (max - min)) * (h - 16) - 8;
          return x.toFixed(1) + "," + y.toFixed(1);
        }).join(" ");
        t.innerHTML = '<div class="pagedesc" style="font-weight:700;margin-bottom:4px">📈 주간 추이</div>' +
          '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '"><polyline points="' + pts +
          '" fill="none" stroke="var(--dev)" stroke-width="2"/>' +
          tr.map(function (v, i) {
            var x = (i / (tr.length - 1)) * (w - 14) + 7;
            var y = h - ((v - min) / (max - min)) * (h - 16) - 8;
            return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="2.5" fill="var(--dev)"/>';
          }).join("") + "</svg>" +
          '<div class="t-muted">' + tr[0] + "% → " + tr[tr.length - 1] + "% (" +
          (tr[tr.length - 1] - tr[0] >= 0 ? "+" : "") + (tr[tr.length - 1] - tr[0]) + "p)</div>";
      }
    }
    var cat = $("#qa-coverage-cat");
    if (cat && cov.byCategory) {
      cat.innerHTML = '<div class="pagedesc" style="font-weight:700;margin-bottom:8px">🗂️ 카테고리별</div>' +
        cov.byCategory.map(function (x) {
          var rp = x.total ? Math.round(x.passed / x.total * 100) : 0;
          var col = rp >= 80 ? "var(--dev)" : (rp >= 60 ? "var(--pm)" : "var(--qa)");
          return '<div class="mbar"><span>' + esc(x.cat) + '</span><div class="bar"><div class="fill" style="width:' + rp +
            "%;background:" + col + '"></div></div><b>' + rp + '%</b><span class="t-muted" style="margin-left:6px">' +
            x.passed + "/" + x.total + "</span></div>";
        }).join("");
    }
    var ag = $("#qa-coverage-agent");
    if (ag && cov.byAgent) {
      ag.innerHTML = '<div class="pagedesc" style="font-weight:700;margin-bottom:8px">🤖 에이전트별 통과율</div>' +
        '<div class="ktbl">' + cov.byAgent.map(function (x) {
          var col = x.rate >= 80 ? "var(--dev)" : "var(--qa)";
          return '<div class="ktr"><span class="krole">' + badge(x.role) + '</span><div class="bar"><div class="fill" style="width:' +
            x.rate + "%;background:" + col + '"></div></div><b>' + x.rate + "%</b>" + (x.rate < 80 ? ' <span class="badge-warn">⚠</span>' : "") + "</div>";
        }).join("") + "</div>";
    }
  }

  function renderQaEval() {
    var el = $("#qa-eval-board");
    if (!el) return;
    var rows = (store.qaEval && store.qaEval.board) || [];
    if (!rows.length) { el.innerHTML = '<div class="empty">평가 데이터가 없습니다.</div>'; return; }
    function gc(g) { return g === "A" ? "#7ed957" : g === "B" ? "#f4c430" : (g === "C" ? "#ff9a3c" : "#ff7a90"); }
    var avg = Math.round(rows.reduce(function (s, a) { return s + (a.score || 0); }, 0) / rows.length);
    var bars = rows.map(function (a) {
      var col = gc(a.grade);
      return '<div class="eval-bar-row"><span class="eval-bar-name">' + esc(a.name) + '</span>' +
        '<div class="eval-bar-track"><div class="eval-bar-fill" style="width:' + Math.max(0, Math.min(100, a.score)) +
        "%;background:" + col + '"></div></div><span class="eval-bar-score" style="color:' + col + '">' +
        a.score + "<small>" + esc(a.grade) + "</small></span></div>";
    }).join("");
    var table = '<div class="eval-table-wrap"><table class="eval-table"><thead><tr>' +
      "<th>역할</th><th>점수</th><th>등급</th><th>완료</th><th>보류</th><th>반려</th><th>코멘트</th>" +
      "</tr></thead><tbody>" + rows.map(function (a) {
        var m = a.metrics || {};
        return "<tr><td class=\"eval-name eval-cell-left\">" + badge(a.role) + esc(a.name) + "</td>" +
          '<td style="font-weight:700;font-size:14px">' + a.score + "</td>" +
          '<td><span class="eval-grade" style="background:' + gc(a.grade) + '">' + esc(a.grade) + "</span></td>" +
          "<td>" + (m.done || 0) + "</td><td>" + (m.blocked || 0) + "</td><td>" + (m.reject || 0) + "</td>" +
          '<td class="eval-note">' + esc(a.comment) + "</td></tr>";
      }).join("") + "</tbody></table></div>";

    el.innerHTML = '<div class="eval-avg">평균 <b>' + avg + '</b>점 <span class="eval-date">' +
      esc(store.qaEval.updated || "") + " · " + rows.length + "명</span></div>" +
      '<div class="eval-bars">' + bars + "</div>" + table;
  }

  /* ── Ops ────────────────────────────────────────────── */
  function buildBrief(b) {
    b = b || {};
    return "오늘 브리핑입니다.\n\n[어제]\n" + (b.yesterday || "—") +
      "\n\n[오늘]\n" + (b.today || "—") + "\n\n[블로커]\n" + (b.blocker || "없음");
  }
  function renderBriefing() {
    var el = $("#ops-brief-out");
    if (!el) return;
    el.textContent = buildBrief(store.briefing);
  }

  function renderCron() {
    var el = $("#ops-cron-list");
    if (!el) return;
    if (!store.cron.length) { el.innerHTML = '<div class="empty">등록된 cron 잡이 없습니다.</div>'; return; }
    el.innerHTML = store.cron.map(function (j) {
      var st = j.enabled ? (j.last_status === "error" ? "bad" : "ok") : "warn";
      var runs = (j.runs || []).map(function (r) {
        return '<button type="button" class="cron-run" data-cron="' + esc(j.id) + '" data-run="' + esc(r.run) + '">📄 ' +
          esc(r.ts) + " · " + fmtSize(r.size) + "</button>";
      }).join("");
      return '<div class="cron-job"><div class="cron-head"><span class="dot ' + st + '"></span>⏰ ' + esc(j.name) +
        ' <span class="t-muted">· ' + esc(j.enabled ? (j.state || "scheduled") : "중지") + " · 이력 " + (j.runs_total || 0) + "개</span></div>" +
        '<div class="cron-meta">🕐 <code>' + esc(j.schedule) + "</code> · 담당 " + badge(j.profile) +
        " · 전달 " + esc(j.deliver || "—") + "</div>" +
        '<div class="cron-meta">최근 ' + esc(j.last_run || "—") + (j.last_status ? " (" + esc(j.last_status) + ")" : "") +
        " · 다음 " + esc(j.next_run || "—") + "</div>" +
        (j.last_error ? '<div class="cron-meta" style="color:var(--qa)">⚠ ' + esc(j.last_error) + "</div>" : "") +
        '<div class="cron-runs">' + runs + "</div></div>";
    }).join("");
  }
  function fmtSize(n) { n = n || 0; return n >= 1024 ? (n / 1024).toFixed(1) + "KB" : n + "B"; }

  function openCronOutput(id, run) {
    openModal("🧾 실행 결과", '<p class="t-muted">불러오는 중…</p>');
    get("/api/cron-output?id=" + encodeURIComponent(id) + "&run=" + encodeURIComponent(run)).then(function (d) {
      if (d && d.text) openModal("🧾 " + (d.ts || run), mdToHtml(d.text));
      else openModal("🧾 실행 결과", '<div class="empty">' + esc((d && d.error) || "내용 없음") + "</div>");
    });
  }

  /* ── 에이전트 통신 ──────────────────────────────────── */
  function threadLabel(name) {
    name = String(name || "");
    return name.charAt(0) === "#" ? name : "#" + name;
  }

  function coralThreads() {
    var by = {}, order = [];
    store.coral.forEach(function (m) {
      var k = m.thread || "unknown";
      if (!by[k]) { by[k] = []; order.push(k); }
      by[k].push(m);
    });
    return order.map(function (k) {
      var list = by[k].slice().sort(function (a, b) {
        if (a.ts !== b.ts) return a.ts < b.ts ? -1 : 1;
        return (a.seq || 0) - (b.seq || 0);
      });
      return { key: k, name: (list[0] && list[0].threadName) || k, msgs: list };
    });
  }

  function renderCoralFilters() {
    var box = $("#coral-role-filter");
    if (!box) return;
    var items = [["all", "전체"]].concat(ROLES.map(function (r) { return [r, ROLE_EMOJI[r] + " " + ROLE_LABEL[r]]; }));
    box.innerHTML = items.map(function (it) {
      return '<button type="button" class="chip-btn' + (ui.coralFilter === it[0] ? " active" : "") + '" data-coral-role="' + it[0] + '">' + it[1] + "</button>";
    }).join("");
    $$(".chip-btn", box).forEach(function (b) {
      b.addEventListener("click", function () {
        ui.coralFilter = b.dataset.coralRole;
        renderCoralFilters();
        renderCoralThreads();
      });
    });
  }

  function renderCoralThreads() {
    var el = $("#coral-list");
    if (!el) return;
    var threads = coralThreads().map(function (t) {
      var msgs = t.msgs.filter(function (m) { return ui.coralFilter === "all" || m.agent === ui.coralFilter || m.agent === "user"; });
      return { key: t.key, name: t.name, msgs: msgs };
    }).filter(function (t) { return t.msgs.length; });

    el.innerHTML = threads.length ? threads.map(function (t) {
      var html = "";
      var lastAgent = null, lastDate = "";
      t.msgs.forEach(function (m) {
        var date = (m.ts || "").slice(0, 10);
        if (date !== lastDate) {
          html += '<div class="thread-date">' + esc(date) + "</div>";
          lastDate = date;
        }
        var me = m.agent === "user";
        var urgent = /URGENT/.test(m.content || "");
        var who = me ? "나" : (ROLE_EMOJI[m.agent] || "🤖") + " " + roleName(m.agent);
        var ava = me ? "🙋" : (ROLE_EMOJI[m.agent] || "🤖");
        if (m.agent === lastAgent) {
          html += '<div class="chat-row ' + (me ? "me" : "them") + ' merged"><div class="chat-bubble' + (urgent ? " urgent" : "") +
            '"><div class="chat-msg">' + esc(m.content) + "</div></div></div>";
        } else {
          html += '<div class="chat-row ' + (me ? "me" : "them") + '"><div class="chat-ava">' + ava + "</div>" +
            '<div class="chat-bubble' + (urgent ? " urgent" : "") + '"><div class="chat-head"><b>' + esc(who) +
            '</b><span class="chat-ts">' + esc((m.ts || "").slice(11)) + "</span></div>" +
            '<div class="chat-msg">' + esc(m.content) + "</div></div></div>";
        }
        lastAgent = m.agent;
      });
      return '<div class="thread-block" data-thread-block="' + esc(t.key) + '">' +
        '<div class="thread-head"><b>' + esc(threadLabel(t.name)) + "</b>" +
        '<span class="thread-sub">' + t.msgs.length + "개 메시지</span></div>" + html + "</div>";
    }).join("") : '<div class="empty">해당 역할의 무전이 없습니다.</div>';

    // 새 메시지가 붙은 스레드가 보이도록 마지막 스레드로 스크롤
    if (el._scrollLast) {
      var blocks = $$(".thread-block", el);
      if (blocks.length) blocks[blocks.length - 1].scrollIntoView({ block: "nearest" });
      el._scrollLast = false;
    }
  }

  function renderCoralComposer() {
    var sel = $("#coral-thread");
    if (!sel) return;
    var threads = coralThreads();
    sel.innerHTML = threads.map(function (t) {
      return '<option value="' + esc(t.key) + '">' + esc(threadLabel(t.name)) + "</option>";
    }).join("");
    if (ui.coralThread && threads.some(function (t) { return t.key === ui.coralThread; })) sel.value = ui.coralThread;
    else if (threads.length) { ui.coralThread = threads[0].key; sel.value = ui.coralThread; }
    sel.onchange = function () { ui.coralThread = sel.value; };

    var rec = $("#coral-recips");
    if (rec && !rec.dataset.built) {
      rec.dataset.built = "1";
      rec.innerHTML = ROLES.map(function (r) {
        return '<button type="button" class="recip' + (ui.recipients.indexOf(r) >= 0 ? " on" : "") + '" data-recip="' + r + '">' +
          ROLE_EMOJI[r] + " " + ROLE_LABEL[r] + "</button>";
      }).join("");
      $$(".recip", rec).forEach(function (b) {
        b.addEventListener("click", function () {
          var r = b.dataset.recip;
          var i = ui.recipients.indexOf(r);
          if (i >= 0) ui.recipients.splice(i, 1); else ui.recipients.push(r);
          b.classList.toggle("on", ui.recipients.indexOf(r) >= 0);
        });
      });
    }
  }

  function sendCoral() {
    var input = $("#coral-input");
    var text = (input.value || "").trim();
    if (!text) { toast("보낼 메시지를 적어 주세요"); input.focus(); return; }
    if (!ui.recipients.length) { toast("받을 에이전트를 하나 이상 골라 주세요"); return; }
    var thread = ui.coralThread;
    var t = coralThreads().filter(function (x) { return x.key === thread; })[0];
    var name = t ? t.name : thread;
    var roles = ui.recipients.slice(0, 2);
    input.value = "";
    post("/api/coral", { thread: thread, threadName: name, text: text, agents: roles }).then(function () {
      $("#coral-list")._scrollLast = true;
      return load();
    }).then(function () {
      toast(ROLE_LABEL[roles[0]] + "에게 보냈어요 · 예시 답변을 기다리는 중");
      var box = $("#" + "coral-list");
      if (box) {
        box.insertAdjacentHTML("beforeend", '<div class="chat-row them typing" id="coral-typing"><div class="chat-ava">' +
          ROLE_EMOJI[roles[0]] + '</div><div class="chat-bubble"><div class="chat-msg">답변을 작성하는 중…</div></div></div>');
      }
      return post("/api/coral-reply", { thread: thread, threadName: name, role: roles[0] });
    }).then(function () {
      var tp = document.getElementById("coral-typing");
      if (tp) tp.remove();
      $("#coral-list")._scrollLast = true;
      return load();
    }).then(function () {
      toast(roleName(roles[0]) + " 답변이 도착했어요");
    });
  }

  /* ── 최근 무전 / 타임라인 ───────────────────────────── */
  function renderCoralStream() {
    var box = $("#coral-stream");
    if (!box) return;
    var latest = store.coral.slice().sort(function (a, b) {
      if (a.ts !== b.ts) return a.ts < b.ts ? 1 : -1;
      return (b.seq || 0) - (a.seq || 0);
    });
    box.innerHTML = latest.slice(0, 7).map(function (m) {
      var who = m.agent === "user" ? "나" : ROLE_EMOJI[m.agent] + " " + roleName(m.agent);
      return '<div class="crow"><span class="cts">' + esc((m.ts || "").slice(5)) + "</span> <b>" + esc(who) + "</b> " +
        esc(clip(m.content, 74)) + "</div>";
    }).join("") || '<div class="empty">무전이 없습니다.</div>';
  }

  function timelineByDate() {
    var by = {}, order = [];
    store.activities.forEach(function (a) {
      if (!by[a.date]) { by[a.date] = []; order.push(a.date); }
      by[a.date].push(a);
    });
    order.sort(function (a, b) { return a < b ? 1 : a > b ? -1 : 0; });
    order.forEach(function (d) {
      by[d].sort(function (a, b) { return a.ts < b.ts ? 1 : a.ts > b.ts ? -1 : 0; });
    });
    return order.map(function (d) { return { date: d, items: by[d] }; });
  }

  function renderTimeline() {
    var el = $("#timeline-list");
    if (!el) return;
    el.innerHTML = timelineByDate().map(function (d) {
      return '<div class="tl-day"><div class="tl-day-label">📅 ' + esc(d.date) + "</div>" +
        d.items.map(function (a) {
          return '<div class="tl-item"><span class="tl-ts">' + esc(a.ts) + "</span>" + badge(a.role) +
            '<span class="tl-text">' + esc(a.text) + "</span></div>";
        }).join("") + "</div>";
    }).join("");
  }

  function renderDashTimeline() {
    var el = $("#dash-timeline-list");
    if (!el) return;
    var latest = store.activities.slice().sort(function (a, b) {
      var ka = a.date + " " + a.ts, kb = b.date + " " + b.ts;
      return ka < kb ? 1 : ka > kb ? -1 : 0;
    });
    el.innerHTML = latest.slice(0, 7).map(function (a) {
      return '<div class="titem"><span class="tts">' + esc(a.date.slice(5) + " " + a.ts) + "</span>" + badge(a.role) + " " + esc(clip(a.text, 62)) + "</div>";
    }).join("");
  }

  /* ── 대시보드 핵심 칸반 ─────────────────────────────── */
  function renderDashKanban() {
    var box = $("#dash-kanban");
    if (!box) return;
    var cols = [
      { s: "running", t: "🔄 진행" },
      { s: "ready", t: "⏳ 대기" },
      { s: "blocked", t: "⛔ 보류" }
    ];
    box.innerHTML = cols.map(function (c) {
      var rows = store.cards.filter(function (x) { return x.status === c.s; });
      return '<div class="kcol"><div class="kcol-h">' + c.t + " · " + rows.length + '</div>' +
        (rows.length ? rows.slice(0, 4).map(function (x) {
          return '<div class="kcard" data-card="' + esc(x.id) + '"><b>' + esc(clip(x.title, 34)) + "</b>" +
            '<div class="kmeta">' + ROLE_EMOJI[x.assignee] + " " + esc(ROLE_LABEL[x.assignee]) + ' · <span class="kbadge">' +
            esc(x.id) + "</span></div></div>";
        }).join("") + (rows.length > 4 ? '<div class="kempty">+' + (rows.length - 4) + "장 더</div>" : "") : '<div class="kempty">-</div>') +
        "</div>";
    }).join("");
  }

  /* ── 작업 실행기 ────────────────────────────────────── */
  function runnerOptions(selected) {
    return [["", "미지정"], ["claude", "Claude Code"], ["codex", "Codex CLI"], ["hermes", "Hermes"]].map(function (o) {
      return '<option value="' + o[0] + '"' + (o[0] === (selected || "") ? " selected" : "") + ">" + o[1] + "</option>";
    }).join("");
  }
  function modelOptions(runner, selected) {
    var opts = (store.models[runner] && store.models[runner].options) || [];
    var list = [["", "실행기 기본 모델"]].concat(opts.map(function (o) { return [o.id, o.label]; }));
    if (selected && !list.some(function (o) { return o[0] === selected; })) list.push([selected, selected + " (목록에 없음)"]);
    return list.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (o[0] === (selected || "") ? " selected" : "") + ">" + esc(o[1]) + "</option>";
    }).join("");
  }

  function fillRoleForm() {
    var role = ui.rolePick;
    var cur = store.settings.roles[role] || {};
    $("#runner-role").value = role;
    $("#runner-role-choice").innerHTML = runnerOptions(cur.runner);
    $("#runner-role-model").innerHTML = modelOptions(cur.runner, cur.model);
    $("#runner-role-model").disabled = !cur.runner || cur.runner === "hermes";
    var a = api.agentOf(role);
    setText("runner-role-state", (a ? a.name : role) + " 기본값: " + (api.runnerName(cur.runner) || "미지정") +
      (cur.model ? " · " + cur.model : " · 실행기 기본 모델"));
  }

  function fillTaskForm() {
    var sel = $("#runner-task");
    var open = store.cards.filter(function (c) { return c.status !== "done"; });
    var running = open.filter(function (c) { return c.status === "running"; });
    var fallback = (running[0] || open.filter(function (c) { return c.status === "ready"; })[0] || open[0] || {}).id || "";
    var keep = ui.taskPick && open.some(function (c) { return c.id === ui.taskPick; }) ? ui.taskPick : fallback;
    ui.taskPick = keep;
    sel.innerHTML = open.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (c.id === keep ? " selected" : "") + ">" +
        esc(clip(c.title, 38)) + " · " + esc(c.id) + "</option>";
    }).join("") || '<option value="">카드 없음</option>';
    var card = open.filter(function (c) { return c.id === keep; })[0];
    var override = card ? store.settings.tasks[card.id] : null;
    var base = card ? (override || store.settings.roles[card.assignee]) : null;
    $("#runner-task-choice").innerHTML = runnerOptions(base ? base.runner : "");
    $("#runner-task-model").innerHTML = modelOptions(base ? base.runner : "", base ? base.model : "");
    $("#runner-task-model").disabled = !base || !base.runner || base.runner === "hermes";
    var eff = $("#runner-effective");
    if (eff) {
      eff.textContent = card
        ? "다음 실행용 선택: " + (base ? api.runnerName(base.runner) + " · " + (base.model || "실행기 기본 모델") : "미지정") +
          (override ? " (작업별)" : " (역할 기본값)")
        : "작업 카드를 선택해 주세요.";
    }
    var sess = $("#runner-session");
    var saved = card ? store.settings.sessions[card.id] : "";
    sess.innerHTML = '<option value="">연결 안 함</option>' + store.sessions.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (s.id === saved ? " selected" : "") + ">" + esc(s.id) + " · " +
        esc({ running: "실행 중", ready: "대기", done: "완료" }[s.status] || s.status) + "</option>";
    }).join("");
    sess.disabled = !card;
    setText("runner-observed", saved ? "관측 중인 세션: " + saved : "관측 중인 세션: 없음");
  }

  function observeSession() {
    var key = $("#runner-task").value;
    var out = $("#runner-observed");
    if (!key || !store.settings.sessions[key]) { out.textContent = "관측 중인 세션: 없음"; return; }
    out.textContent = "연결된 세션 상태를 확인하는 중…";
    get("/api/runner-session?task=" + encodeURIComponent(key)).then(function (x) {
      if (x.state === "connected") {
        out.textContent = "관측한 세션: " + ({ running: "실행 중", ready: "대기", done: "완료" }[x.status] || x.status) +
          " · 최근 실행기 " + api.runnerName(x.runner) + " · 실제 모델 " + (x.model || "미확인");
      } else {
        out.textContent = "연결된 세션의 상태를 확인할 수 없습니다.";
      }
    });
  }

  function renderRunner() {
    fillRoleForm();
    fillTaskForm();
  }

  /* ── 전체 렌더 ──────────────────────────────────────── */
  function renderAll() {
    renderStats();
    renderInfraBand();
    renderRoster();
    renderHealth();
    renderEnvTree();
    renderAllKanban();
    renderPmOverview();
    renderPmCommands();
    renderSnippets();
    renderBugs();
    renderInfraStatus();
    renderInfraResources();
    renderChecklist();
    renderCoverage();
    renderQaEval();
    renderBriefing();
    renderCron();
    renderCoralFilters();
    renderCoralThreads();
    renderCoralComposer();
    renderCoralStream();
    renderTimeline();
    renderDashTimeline();
    renderDashKanban();
    renderRunner();

    var d = new Date();
    function p(n) { return (n < 10 ? "0" : "") + n; }
    setText("updated", "마지막 갱신 " + p(d.getHours()) + ":" + p(d.getMinutes()) + " · 가상 데이터");
  }

  /* ── 이벤트 연결 ────────────────────────────────────── */
  function bind() {
    $$(".navbtn").forEach(function (b) {
      b.addEventListener("click", function () { switchTab(b.dataset.role); });
      b.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); switchTab(b.dataset.role); }
      });
      b.setAttribute("tabindex", "0");
      b.setAttribute("role", "button");
    });

    $$(".subtab").forEach(function (st) {
      st.addEventListener("click", function () {
        var role = st.dataset.sub.split("-")[0];
        $$("#view-" + role + " .subtab").forEach(function (x) { x.classList.remove("active"); });
        st.classList.add("active");
        $$("#view-" + role + " .subview").forEach(function (v) { v.classList.remove("active"); });
        var sv = document.getElementById("sub-" + st.dataset.sub);
        if (sv) sv.classList.add("active");
      });
    });

    $("#refresh-btn").addEventListener("click", function () {
      load().then(function () { toast("데모 데이터를 다시 읽었습니다"); });
    });
    $("#new-task-btn").addEventListener("click", openTaskModal);
    $("#side-new-task").addEventListener("click", openTaskModal);
    $("#task-modal-close").addEventListener("click", closeTaskModal);
    $("#task-modal").addEventListener("click", function (e) { if (e.target === this) closeTaskModal(); });
    $("#modal-close").addEventListener("click", closeModal);
    $("#modal").addEventListener("click", function (e) { if (e.target === this) closeModal(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { closeModal(); closeTaskModal(); }
    });

    $("#side-reset").addEventListener("click", function () {
      post("/api/reset", {}).then(function () {
        ui.filters = { pm: { status: "all", q: "" }, dev: { status: "all", q: "" }, infra: { status: "all", q: "" }, qa: { status: "all", q: "" }, ops: { status: "all", q: "" } };
        ui.coralFilter = "all";
        $$(".filters[data-filters]").forEach(function (f) { f.dataset.built = ""; f.innerHTML = ""; });
        var rec = $("#coral-recips"); if (rec) rec.dataset.built = "";
        return load();
      }).then(function () { switchTab("dashboard"); toast("데모를 처음 상태로 돌렸습니다"); });
    });

    // 카드 · 로스터 · cron 클릭 위임
    document.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-card],[data-role-card],[data-cron],[data-card-status]") : null;
      if (!t) return;
      if (t.dataset.cardStatus) {
        var cid = t.dataset.cardId, st = t.dataset.cardStatus;
        post("/api/card-status", { id: cid, status: st }).then(function (r) {
          if (r.error) { toast(r.error); return; }
          return load().then(function () {
            toast("카드 상태를 " + statusLabel(st) + "로 바꿨어요");
            openCard(cid);
          });
        });
        return;
      }
      if (t.dataset.card) { openCard(t.dataset.card); return; }
      if (t.dataset.roleCard) { openRoleModal(t.dataset.roleCard); return; }
      if (t.dataset.cron) { openCronOutput(t.dataset.cron, t.dataset.run); return; }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      var t = e.target.closest && e.target.closest("[data-role-card]");
      if (t) openRoleModal(t.dataset.roleCard);
    });

    // 새 업무 등록
    $("#task-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var title = $("#tf-title").value.trim();
      var body = $("#tf-body").value.trim();
      if (!title || !body) return;
      var mode = $("#tf-mode").value;
      var prio = $("#tf-priority").value;
      post("/api/kanban", { title: title, body: body, mode: mode, priority: prio }).then(function (r) {
        closeTaskModal();
        $("#task-form").reset();
        return load().then(function () {
          var n = (r.cards || []).length;
          var target = mode === "pm" ? "pm" : mode;
          ui.filters[target] = { status: "all", q: "" };
          var fb = $('.filters[data-filters="' + target + '"]');
          if (fb) { fb.dataset.built = ""; fb.innerHTML = ""; }
          renderAllKanban();
          toast("지시서를 카드 " + n + "장으로 등록했어요");
          switchTab(target);
          $$(".subtab", document.getElementById("view-" + (mode === "pm" ? "pm" : mode))).forEach(function (x, i) { if (i === 0) x.click(); });
        });
      });
    });

    // 작업 실행기
    $("#runner-role-pick").addEventListener("change", function (e) {
      ui.rolePick = e.target.value;
      fillRoleForm();
    });
    $("#runner-role-choice").addEventListener("change", function (e) {
      $("#runner-role-model").innerHTML = modelOptions(e.target.value, "");
      $("#runner-role-model").disabled = !e.target.value || e.target.value === "hermes";
    });
    $("#runner-role-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var value = null;
      var runner = $("#runner-role-choice").value;
      var model = $("#runner-role-model").value;
      if (runner) value = { runner: runner };
      if (runner && model) value.model = model;
      post("/api/runner-settings", { group: "roles", key: ui.rolePick, value: value }).then(function (r) {
        store.settings = r.settings;
        renderRoster();
        fillRoleForm();
        toast(ROLE_LABEL[ui.rolePick] + " 기본 실행기를 저장했어요 · 다음 실행부터 적용");
      });
    });
    $("#runner-task").addEventListener("change", function (e) { ui.taskPick = e.target.value; fillTaskForm(); });
    $("#runner-task-choice").addEventListener("change", function (e) {
      $("#runner-task-model").innerHTML = modelOptions(e.target.value, "");
      $("#runner-task-model").disabled = !e.target.value || e.target.value === "hermes";
    });
    $("#runner-task-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var key = $("#runner-task").value;
      if (!key) { toast("작업 카드를 먼저 골라 주세요"); return; }
      var runner = $("#runner-task-choice").value;
      var model = $("#runner-task-model").value;
      var value = runner ? { runner: runner } : null;
      if (runner && model) value.model = model;
      post("/api/runner-settings", { group: "tasks", key: key, value: value }).then(function (r) {
        store.settings = r.settings;
        fillTaskForm();
        renderAllKanban();
        toast(key + " 실행기 선택을 저장했어요");
      });
    });
    $("#runner-session-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var key = $("#runner-task").value;
      if (!key) return;
      post("/api/runner-settings", { group: "sessions", key: key, value: $("#runner-session").value || null }).then(function (r) {
        store.settings = r.settings;
        fillTaskForm();
        observeSession();
        toast("세션 연결을 저장했어요");
      });
    });
    $("#runner-observe").addEventListener("click", observeSession);

    // Dev 스니펫
    $("#dev-snippet-save").addEventListener("click", function () {
      var v = $("#dev-snippet-input").value.trim();
      if (!v) return;
      var list = store.snippets.slice();
      list.unshift({ ts: new Date().toISOString().slice(0, 10), lang: "python", code: v });
      post("/api/dev-snippets", list).then(function () {
        $("#dev-snippet-input").value = "";
        return load();
      }).then(function () { toast("스니펫을 저장했어요 (데모)"); });
    });

    // QA 체크리스트
    $("#qa-checklist-list").addEventListener("change", function (e) {
      var label = e.target.closest("[data-check]");
      if (!label) return;
      var id = label.dataset.check;
      var item = store.checklist.filter(function (c) { return c.id === id; })[0];
      if (!item) return;
      item.done = e.target.checked;
      label.classList.toggle("done", item.done);
      post("/api/qa-checklist", store.checklist).then(function () {
        var doneN = store.checklist.filter(function (c) { return c.done; }).length;
        setText("qa-checklist-count", doneN + "/" + store.checklist.length + " 완료");
        toast(item.done ? "항목을 확인 처리했어요" : "확인을 해제했어요");
      });
    });
    $("#qa-checklist-save").addEventListener("click", function () {
      var v = $("#qa-checklist-input").value.trim();
      if (!v) return;
      store.checklist.push({ id: "c" + (store.checklist.length + 1) + "-" + Date.now().toString(36), text: v, cat: "추가", done: false });
      post("/api/qa-checklist", store.checklist).then(function () {
        $("#qa-checklist-input").value = "";
        return load();
      }).then(function () { toast("체크리스트에 추가했어요"); });
    });

    // Ops 브리핑
    $("#ops-brief-save").addEventListener("click", function () {
      var b = { yesterday: $("#ops-y").value, today: $("#ops-t").value, blocker: $("#ops-b").value };
      post("/api/ops-briefing", b).then(function () {
        store.briefing = b;
        renderBriefing();
        toast("브리핑을 생성했어요");
      });
    });
    $("#ops-brief-copy").addEventListener("click", function () {
      var txt = $("#ops-brief-out").textContent || "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { toast("브리핑을 복사했어요"); },
          function () { toast("복사가 막혀 있어요. 직접 선택해 주세요"); });
      } else { toast("이 브라우저에서는 자동 복사를 쓸 수 없어요"); }
    });

    // 무전
    $("#coral-send").addEventListener("click", sendCoral);
    $("#coral-input").addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") sendCoral();
    });
    $("#coral-thread").addEventListener("change", function (e) { ui.coralThread = e.target.value; });

    window.addEventListener("hashchange", function () {
      switchTab((location.hash || "#dashboard").slice(1));
    });
    var assistantLink = $("#assistant-link");
    if (assistantLink) {
      assistantLink.addEventListener("click", function (e) {
        e.preventDefault();
        var section = document.getElementById("assistant");
        if (section && section.scrollIntoView) section.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  /* ── 시작 ───────────────────────────────────────────── */
  function init() {
    fillRoleForm();
    fillTaskForm();
    bind();
    var start = (location.hash || "").slice(1);
    switchTab(TITLES[start] ? start : "dashboard");
    load();
  }

  // 에이전트 도구(js/page-api.js)가 화면을 다시 그릴 수 있도록 기존 함수를 그대로 노출한다.
  // 상태는 여전히 하나다(AHMock 싱글턴). 복사본을 만들지 않는다.
  window.AHPage = {
    refresh: load,
    openCard: openCard,
    switchTab: switchTab
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

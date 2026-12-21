/* workspace-view.js — 워크스페이스 상태를 에이전트가 읽는 모양으로 다듬는다.
 *
 * 이 파일은 순수 함수만 둔다. 화면(js/page-api.js, window.AHMock)과
 * 브리지(bridge/bridge-actions.js, data/workspace.snapshot.json)가 같은 함수를
 * 써서, 같은 이름의 읽기 액션이 같은 모양의 결과를 돌려준다.
 * 인자 검증과 거부 문구도 여기서 만든다. 거부는 {ok:false, reason, field}이며
 * 예외를 던지지 않는다.
 */

export const ROLES = ["pm", "dev", "infra", "qa", "ops"];
export const STATUSES = ["ready", "running", "done", "blocked", "archived"];
export const PRIORITIES = ["보통", "높음", "급함"];
export const ROLE_LABEL = { pm: "PM", dev: "Dev", infra: "Infra", qa: "QA", ops: "Ops" };

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function pad(n) {
  return (n < 10 ? "0" : "") + n;
}

/**
 * 오늘 날짜를 모델이 바로 쓸 수 있는 모양으로 만든다.
 *
 * :param date: 기준 시각(기본값은 지금).
 * :return: {date:"YYYY-MM-DD", weekday:"Monday", label:"Mon, Dec 21, 2026"}.
 */
export function todayOf(date = new Date()) {
  const y = date.getFullYear();
  const m = date.getMonth();
  const d = date.getDate();
  const weekday = WEEKDAYS[date.getDay()];
  return {
    date: `${y}-${pad(m + 1)}-${pad(d)}`,
    weekday: weekday,
    label: `${weekday.slice(0, 3)}, ${MONTHS[m]} ${d}, ${y}`,
  };
}

export class WorkspaceView {
  /**
   * @param data: AHMock.state() 또는 data/workspace.snapshot.json 의 데이터.
   * @param ctx: {t, lang, page, now}. t 는 문자열 번역 함수(없으면 그대로), now 는 Date.
   */
  constructor(data, ctx = {}) {
    this.data = data;
    this.t = typeof ctx.t === "function" ? ctx.t : (s) => s;
    this.lang = ctx.lang || "en";
    this.page = ctx.page || {};
    this.now = ctx.now instanceof Date ? ctx.now : new Date();
  }

  /** 문자열을 현재 UI 언어로 옮긴다. */
  tr(value) {
    return typeof value === "string" && value ? this.t(value) : value;
  }

  agent(role) {
    return (this.data.agents || []).find((a) => a.role === role) || null;
  }

  agentName(role) {
    const a = this.agent(role);
    return a ? this.tr(a.name) : (ROLE_LABEL[role] || role);
  }

  runnerName(key) {
    const m = (this.data.models || {})[key];
    return m ? this.tr(m.label) : (key || "");
  }

  /** 카드에 적용될 실행기(작업별 선택 > 역할 기본값). */
  execFor(card) {
    if (!card) return null;
    const settings = this.data.runnerSettings || { roles: {}, tasks: {} };
    const override = (settings.tasks || {})[card.id];
    const base = override || (settings.roles || {})[card.assignee] || null;
    if (!base) return null;
    return {
      runner: base.runner || "",
      runnerLabel: this.runnerName(base.runner),
      model: base.model || "",
      source: override ? "task" : "role",
    };
  }

  /** 막힌 카드의 사유: 마지막 로그 한 줄(없으면 설명). */
  blockedReason(card) {
    if (card.status !== "blocked") return undefined;
    const logs = card.logs || [];
    const last = logs.length ? logs[logs.length - 1].text : "";
    return this.tr(last || card.description || "");
  }

  /** 목록에 쓰는 카드 요약. */
  cardSummary(card) {
    const out = {
      id: card.id,
      title: this.tr(card.title),
      assignee: card.assignee,
      status: card.status,
      priority: card.priority || "보통",
    };
    const reason = this.blockedReason(card);
    if (reason) out.blockedReason = reason;
    return out;
  }

  /** 읽기: 워크스페이스 한눈에 보기 + 페이지 사실. */
  state() {
    const cards = this.data.cards || [];
    const byStatus = {};
    STATUSES.forEach((s) => { byStatus[s] = 0; });
    const byRole = {};
    ROLES.forEach((r) => { byRole[r] = { open: 0, done: 0, total: 0 }; });
    for (const card of cards) {
      if (Object.hasOwn(byStatus, card.status)) byStatus[card.status] += 1;
      const bucket = byRole[card.assignee];
      if (bucket) {
        bucket.total += 1;
        if (card.status === "done") bucket.done += 1;
        else bucket.open += 1;
      }
    }
    const blocked = cards.filter((c) => c.status === "blocked").map((c) => this.cardSummary(c));
    const project = this.data.project || {};
    return {
      ok: true,
      project: {
        name: project.name || "",
        testCommand: project.testCommand || "",
        branch: project.branch || "",
      },
      today: todayOf(this.now),
      counts: { total: cards.length, byStatus: byStatus, byRole: byRole },
      blocked: blocked,
      page: clone(this.page),
      language: this.lang,
    };
  }

  /** 읽기: 카드 목록(역할·상태·검색어로 거르기). */
  listCards(args = {}) {
    const { assignee, status, query, limit } = args;
    if (assignee !== undefined && !ROLES.includes(assignee)) {
      return { ok: false, reason: `Unknown role "${assignee}". Use one of: ${ROLES.join(", ")}.`, field: "assignee" };
    }
    if (status !== undefined && !STATUSES.includes(status)) {
      return { ok: false, reason: `Unknown status "${status}". Use one of: ${STATUSES.join(", ")}.`, field: "status" };
    }
    let needle = "";
    if (query !== undefined) {
      if (typeof query !== "string") return { ok: false, reason: "query must be text.", field: "query" };
      if (query.length > 80) return { ok: false, reason: "query must be 80 characters or fewer.", field: "query" };
      needle = query.trim().toLowerCase();
    }
    let max = 20;
    if (limit !== undefined) {
      if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
        return { ok: false, reason: "limit must be a whole number from 1 to 50.", field: "limit" };
      }
      max = limit;
    }
    const cards = (this.data.cards || []).filter((c) => {
      if (assignee !== undefined && c.assignee !== assignee) return false;
      if (status !== undefined && c.status !== status) return false;
      if (needle) {
        const hay = `${c.id} ${c.title || ""} ${c.description || ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    const shown = cards.slice(0, max).map((c) => this.cardSummary(c));
    return { ok: true, total: cards.length, count: shown.length, cards: shown };
  }

  /** 읽기: 카드 상세. */
  getCard(args = {}) {
    const id = args.id;
    if (typeof id !== "string" || !id.trim()) {
      return { ok: false, reason: "A card ID is required. Use list_cards to find one.", field: "id" };
    }
    if (id.length > 20) {
      return { ok: false, reason: "A card ID is at most 20 characters.", field: "id" };
    }
    const card = (this.data.cards || []).find((c) => c.id === id);
    if (!card) {
      return { ok: false, reason: `No card found with ID "${id}". Use list_cards to see the current card IDs.`, field: "id" };
    }
    const report = card.report ? {
      summary: this.tr(card.report.summary || ""),
      changes: (card.report.changes || []).map((ch) => ({ before: this.tr(ch.before), after: this.tr(ch.after) })),
      files: (card.report.files || []).map((f) => ({ type: this.tr(f.type), path: f.path })),
      test: card.report.test ? clone(card.report.test) : null,
      machine: card.report.machine ? clone(card.report.machine) : null,
      cards: clone(card.report.cards || []),
    } : null;
    return {
      ok: true,
      card: {
        id: card.id,
        title: this.tr(card.title),
        assignee: card.assignee,
        assigneeName: this.agentName(card.assignee),
        status: card.status,
        priority: card.priority || "보통",
        created: card.created || "",
        root: Boolean(card.root),
        description: this.tr(card.description || ""),
        steps: (card.steps || []).map((s) => ({ text: this.tr(s.text), done: Boolean(s.done) })),
        logs: (card.logs || []).map((l) => ({ ts: l.ts, role: l.role, text: this.tr(l.text) })),
        report: report,
        runner: this.execFor(card),
      },
    };
  }

  /** 읽기: 역할 하나의 프로필과 현황. */
  roleProfile(args = {}) {
    const role = args.role;
    if (typeof role !== "string" || !ROLES.includes(role)) {
      return { ok: false, reason: `Unknown role "${role}". Use one of: ${ROLES.join(", ")}.`, field: "role" };
    }
    const agent = this.agent(role);
    if (!agent) {
      return { ok: false, reason: `No profile is stored for role "${role}".`, field: "role" };
    }
    const settings = (this.data.runnerSettings || {}).roles || {};
    const saved = settings[role] || { runner: agent.runner, model: agent.model };
    const cards = (this.data.cards || []).filter((c) => c.assignee === role);
    const recent = cards.slice(0, 4).map((c) => ({ id: c.id, title: this.tr(c.title), status: c.status }));
    const cov = (this.data.qaCoverage || {}).byAgent || [];
    const covRow = cov.find((x) => x.role === role) || null;
    const evalRow = ((this.data.qaEval || {}).board || []).find((x) => x.role === role) || null;
    return {
      ok: true,
      role: role,
      label: ROLE_LABEL[role],
      name: this.tr(agent.name),
      emoji: agent.emoji,
      identity: this.tr(agent.identity),
      intro: this.tr(agent.intro),
      tone: this.tr(agent.tone),
      duties: (agent.duties || []).map((d) => this.tr(d)),
      provider: agent.provider,
      fallback: agent.fallback,
      runner: {
        runner: saved.runner || "",
        label: this.runnerName(saved.runner),
        model: saved.model || "",
        source: "saved role default",
      },
      profileDefault: { runner: agent.runner, model: agent.model },
      cards: {
        open: cards.filter((c) => c.status !== "done").length,
        done: cards.filter((c) => c.status === "done").length,
        total: cards.length,
        recent: recent,
      },
      qa: {
        passRate: covRow ? covRow.rate : null,
        score: evalRow ? evalRow.score : null,
        grade: evalRow ? evalRow.grade : null,
      },
    };
  }

  /** 읽기: QA 보고서. */
  qaReport() {
    const cov = this.data.qaCoverage || {};
    const total = cov.total || 0;
    const passed = cov.passed || 0;
    const percent = total ? Math.round((passed / total) * 100) : 0;
    const gate = cov.gate || 80;
    const board = ((this.data.qaEval || {}).board || []);
    const average = board.length ? Math.round(board.reduce((s, a) => s + (a.score || 0), 0) / board.length) : 0;
    const checklist = this.data.qaChecklist || [];
    return {
      ok: true,
      coverage: {
        total: total,
        passed: passed,
        failed: cov.failed || 0,
        percent: percent,
        gate: gate,
        pass: percent >= gate,
      },
      byCategory: (cov.byCategory || []).map((x) => ({
        category: this.tr(x.cat),
        total: x.total,
        passed: x.passed,
        percent: x.total ? Math.round((x.passed / x.total) * 100) : 0,
      })),
      byAgent: (cov.byAgent || []).map((x) => ({
        role: x.role,
        name: this.agentName(x.role),
        passRate: x.rate,
      })),
      trend: clone(cov.trend || []),
      evaluation: {
        updated: this.tr((this.data.qaEval || {}).updated || ""),
        average: average,
        board: board.map((b) => ({
          role: b.role,
          name: this.tr(b.name),
          score: b.score,
          grade: b.grade,
          comment: this.tr(b.comment),
          metrics: clone(b.metrics || {}),
        })),
      },
      checklist: {
        done: checklist.filter((c) => c.done).length,
        total: checklist.length,
        items: checklist.map((c) => ({
          id: c.id,
          text: this.tr(c.text),
          category: this.tr(c.cat),
          done: Boolean(c.done),
        })),
      },
    };
  }

  /** 읽기: cron 목록과 Ops 브리핑. run 본문은 page-api가 붙인다. */
  reports(args = {}) {
    const cron = this.data.cron || [];
    const jobId = args.job;
    const runFile = args.run;
    if (jobId !== undefined) {
      if (typeof jobId !== "string" || !cron.some((j) => j.id === jobId)) {
        return { ok: false, reason: `Unknown job "${jobId}". Use one of: ${cron.map((j) => j.id).join(", ")}.`, field: "job" };
      }
    }
    if (runFile !== undefined) {
      if (typeof runFile !== "string" || !runFile.trim()) {
        return { ok: false, reason: "run must be a run file name from the job's runs.", field: "run" };
      }
      if (runFile.length > 40) {
        return { ok: false, reason: "run must be 40 characters or fewer.", field: "run" };
      }
      if (jobId === undefined) {
        return { ok: false, reason: "Pass job together with run, using an ID from website_get_reports.", field: "job" };
      }
      const job = cron.find((j) => j.id === jobId);
      if (!(job.runs || []).some((r) => r.run === runFile)) {
        return { ok: false, reason: `Job "${jobId}" has no run "${runFile}". Pick one from its runs list.`, field: "run" };
      }
    }
    const briefing = this.data.opsBriefing || {};
    const briefingText = [
      "Daily briefing",
      "",
      "[Yesterday]",
      this.tr(briefing.yesterday || "—"),
      "",
      "[Today]",
      this.tr(briefing.today || "—"),
      "",
      "[Blockers]",
      this.tr(briefing.blocker || "none"),
    ].join("\n");
    const jobs = cron.map((j) => ({
      id: j.id,
      name: this.tr(j.name),
      schedule: this.tr(j.schedule),
      enabled: Boolean(j.enabled),
      state: this.tr(j.state || (j.enabled ? "scheduled" : "stopped")),
      profile: j.profile,
      owner: this.agentName(j.profile),
      deliver: j.deliver || "",
      lastRun: j.last_run || "",
      lastStatus: j.last_status || "",
      lastError: j.last_error ? this.tr(j.last_error) : "",
      nextRun: j.next_run || "",
      runsTotal: j.runs_total || 0,
      runs: (j.runs || []).map((r) => ({ ts: r.ts, run: r.run, size: r.size })),
    }));
    const out = {
      ok: true,
      cron: jobs,
      briefing: {
        yesterday: this.tr(briefing.yesterday || ""),
        today: this.tr(briefing.today || ""),
        blocker: this.tr(briefing.blocker || ""),
        text: briefingText,
      },
    };
    if (jobId !== undefined && runFile !== undefined) {
      out.runRequest = { job: jobId, run: runFile };
    }
    return out;
  }

  /** 읽기: 에이전트 무전. thread를 주지 않으면 가장 최근 스레드를 돌려준다. */
  radio(args = {}) {
    const all = this.data.coral || [];
    const groups = new Map();
    for (const m of all) {
      const key = m.thread || "unknown";
      if (!groups.has(key)) groups.set(key, { thread: key, name: m.threadName || key, messages: [] });
      groups.get(key).messages.push(m);
    }
    const sortMsgs = (list) => list.slice().sort((a, b) => {
      if (a.ts !== b.ts) return a.ts < b.ts ? -1 : 1;
      return (a.seq || 0) - (b.seq || 0);
    });
    const threads = [...groups.values()].map((g) => {
      const msgs = sortMsgs(g.messages);
      const last = msgs[msgs.length - 1];
      return { thread: g.thread, name: this.tr(g.name), messages: msgs.length, lastTs: last ? last.ts : "" };
    });
    let wanted = args.thread;
    if (wanted !== undefined) {
      if (typeof wanted !== "string" || !wanted.trim()) {
        return { ok: false, reason: "thread must be a thread key from the threads list.", field: "thread" };
      }
      if (wanted.length > 60) {
        return { ok: false, reason: "thread must be 60 characters or fewer.", field: "thread" };
      }
      const match = [...groups.values()].find((g) => g.thread === wanted || g.name === wanted);
      if (!match) {
        return { ok: false, reason: `Unknown thread "${wanted}". Use a thread key from the threads list.`, field: "thread" };
      }
      wanted = match.thread;
    } else {
      const newest = threads.slice().sort((a, b) => (a.lastTs < b.lastTs ? 1 : a.lastTs > b.lastTs ? -1 : 0))[0];
      wanted = newest ? newest.thread : null;
    }
    const selected = wanted === null ? null : groups.get(wanted);
    const messages = selected
      ? sortMsgs(selected.messages).map((m) => ({
        thread: m.thread,
        agent: m.agent,
        ts: m.ts,
        content: this.tr(m.content),
      }))
      : [];
    return {
      ok: true,
      threads: threads,
      thread: wanted,
      threadName: selected ? this.tr(selected.name) : "",
      messages: messages,
    };
  }

  /** 읽기: 실행기 설정·모델 카탈로그·세션. */
  runnerSettings() {
    const models = this.data.models || {};
    const settings = this.data.runnerSettings || { roles: {}, tasks: {}, sessions: {} };
    const cards = this.data.cards || [];
    const cardTitle = (id) => {
      const c = cards.find((x) => x.id === id);
      return c ? this.tr(c.title) : "";
    };
    return {
      ok: true,
      testCommand: (this.data.project || {}).testCommand || "",
      runners: Object.keys(models).map((key) => ({
        id: key,
        label: this.tr(models[key].label),
        note: this.tr(models[key].note),
        models: (models[key].options || []).map((o) => ({ id: o.id, label: this.tr(o.label) })),
      })),
      roles: ROLES.map((role) => {
        const cur = (settings.roles || {})[role] || {};
        return {
          role: role,
          name: this.agentName(role),
          runner: cur.runner || "",
          runnerLabel: this.runnerName(cur.runner),
          model: cur.model || "",
          modelSource: cur.model ? "saved" : "runner default",
          profileDefault: this.agent(role) ? { runner: this.agent(role).runner, model: this.agent(role).model } : null,
        };
      }),
      taskOverrides: Object.entries(settings.tasks || {}).map(([id, v]) => ({
        id: id,
        title: cardTitle(id),
        runner: v.runner || "",
        runnerLabel: this.runnerName(v.runner),
        model: v.model || "",
      })),
      linkedSessions: Object.entries(settings.sessions || {}).map(([task, session]) => ({ task: task, session: session })),
      sessions: (this.data.sessions || []).map((s) => ({
        id: s.id,
        status: s.status,
        task: s.task,
        title: cardTitle(s.task),
        runner: s.runner,
        runnerLabel: this.runnerName(s.runner),
        model: s.model || "",
        last: s.last || "",
      })),
    };
  }
}

export default WorkspaceView;

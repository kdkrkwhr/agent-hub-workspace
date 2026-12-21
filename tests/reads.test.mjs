// Checks the eight read tools against the demo data, their filters and refusals, and that
// none of them changes the page. Run: node --test "tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { loadSite, BASE, NETWORK_NAME } from "./site_harness.mjs";

await loadSite();
const Page = await import("../js/page-api.js");
const { registerActions } = await import("../site-actions.js");
const { ActionRegistry } = await import("../runtime/actions.js");

const scope = { base: BASE, network: NETWORK_NAME };

async function registry() {
  const actions = new ActionRegistry();
  await registerActions({ register: actions.register.bind(actions, scope) });
  return actions;
}

function refOf(actions, name) {
  for (const entry of actions.catalog(scope)) {
    if (entry.name === name) return entry.ref;
  }
  throw new Error(`Action ${name} is not registered.`);
}

async function readViaRegistry(actions, name, args) {
  const plan = actions.prepare({ kind: "action", action: refOf(actions, name), arguments: args });
  const receipts = await actions.execute(plan, async () => true, "test-read");
  return receipts[0].result;
}

test("state reports the workspace, a fresh today, counts and page facts", async () => {
  const state = await Page.state();
  assert.equal(state.ok, true);
  assert.deepEqual(state.project, { name: "library-search", testCommand: "python -B -m unittest discover -v", branch: "main" });
  assert.equal(state.counts.total, 26);
  assert.deepEqual(state.counts.byStatus, { ready: 7, running: 6, done: 11, blocked: 2, archived: 0 });
  assert.deepEqual(state.counts.byRole.pm, { open: 3, done: 2, total: 5 });
  assert.deepEqual(state.counts.byRole.dev, { open: 4, done: 2, total: 6 });
  assert.deepEqual(state.blocked.map((c) => c.id), ["K-1209-12", "K-1209-18"]);
  assert.ok(state.blocked[0].blockedReason, "A blocked card says why.");
  assert.equal(state.page.repo, "https://github.com/kdkrkwhr/agent-hub-workspace");
  assert.match(state.page.intro, /\/intro\.html$/);
  assert.equal(state.page.runCommand, "python local/app.py");
  assert.equal(state.page.partner.label, "Agent Customs");
  assert.equal(state.page.partner.url, "https://montbaga.github.io/agent-customs/");
  assert.equal(state.page.partner.network, "https://montbaga.github.io/agent-customs/agent_customs");
  assert.equal(state.language, "en");

  // today is worked out from the clock on each call, so a page left open past midnight
  // still reports the new date and its weekday.
  const RealDate = Date;
  let now = new RealDate(2026, 11, 21, 23, 59, 30).getTime();
  globalThis.Date = class extends RealDate {
    constructor(...args) {
      super(...(args.length ? args : [now]));
    }
    static now() {
      return now;
    }
  };
  try {
    const first = await Page.state();
    now += 90 * 1000;
    const second = await Page.state();
    assert.deepEqual(first.today, { date: "2026-12-21", weekday: "Monday", label: "Mon, Dec 21, 2026" });
    assert.deepEqual(second.today, { date: "2026-12-22", weekday: "Tuesday", label: "Tue, Dec 22, 2026" });
  } finally {
    globalThis.Date = RealDate;
  }
});

test("list_cards filters by role, status, query and limit, and refuses bad filters", async () => {
  const all = await Page.listCards({});
  assert.equal(all.ok, true);
  assert.equal(all.total, 26);
  assert.equal(all.count, 20, "The default limit is 20 cards.");

  const qa = await Page.listCards({ assignee: "qa" });
  assert.equal(qa.total, 5);
  assert.ok(qa.cards.every((c) => c.assignee === "qa"));

  const blocked = await Page.listCards({ status: "blocked" });
  assert.deepEqual(blocked.cards.map((c) => c.id).sort(), ["K-1209-12", "K-1209-18"]);
  assert.ok(blocked.cards.every((c) => typeof c.blockedReason === "string" && c.blockedReason.length > 0));
  const ready = await Page.listCards({ status: "ready" });
  assert.ok(ready.cards.every((c) => c.status === "ready" && !("blockedReason" in c)));

  const found = await Page.listCards({ query: "페이지네이션" });
  assert.ok(found.total >= 1);
  assert.ok(found.cards.some((c) => c.id === "K-1209-18"));
  const byId = await Page.listCards({ query: "K-1209-16" });
  assert.deepEqual(byId.cards.map((c) => c.id), ["K-1209-16"]);

  const one = await Page.listCards({ limit: 1 });
  assert.equal(one.count, 1);
  assert.equal(one.total, 26);

  const badRole = await Page.listCards({ assignee: "hr" });
  assert.equal(badRole.ok, false);
  assert.equal(badRole.field, "assignee");
  const badStatus = await Page.listCards({ status: "lost" });
  assert.equal(badStatus.ok, false);
  assert.equal(badStatus.field, "status");
  assert.equal((await Page.listCards({ limit: 0 })).field, "limit");
  assert.equal((await Page.listCards({ query: "x".repeat(81) })).field, "query");

  const actions = await registry();
  assert.throws(() => actions.prepare({ kind: "action", action: refOf(actions, "list_cards"), arguments: { assignee: "hr" } }), /Invalid arguments\.assignee/);
  assert.throws(() => actions.prepare({ kind: "action", action: refOf(actions, "list_cards"), arguments: { limit: 51 } }), /Invalid arguments\.limit/);
  const viaTool = await readViaRegistry(actions, "list_cards", { assignee: "qa", status: "blocked" });
  assert.deepEqual(viaTool.cards.map((c) => c.id), ["K-1209-18"]);
});

test("get_card returns steps, logs, report and runner, and refuses unknown IDs", async () => {
  const blocked = await Page.getCard({ id: "K-1209-18" });
  assert.equal(blocked.ok, true);
  assert.equal(blocked.card.status, "blocked");
  assert.equal(blocked.card.assignee, "qa");
  assert.equal(blocked.card.steps.length, 3);
  assert.equal(blocked.card.steps.filter((s) => s.done).length, 2);
  assert.equal(blocked.card.logs.length, 2);
  assert.equal(blocked.card.report, null);
  assert.deepEqual(blocked.card.runner, { runner: "claude", runnerLabel: "Claude Code", model: "claude-opus-4-6", source: "role" });

  const done = await Page.getCard({ id: "K-1208-02" });
  assert.equal(done.card.report.files.length, 2);
  assert.equal(done.card.report.test.passed, 2);
  assert.equal(done.card.report.test.total, 2);
  assert.equal(done.card.report.machine.runner, "codex");

  // A card with its own runner override uses it (K-1209-14 -> codex / gpt-5.6-terra).
  const overridden = await Page.getCard({ id: "K-1209-14" });
  assert.equal(overridden.card.runner.source, "task");
  assert.equal(overridden.card.runner.runner, "codex");
  assert.equal(overridden.card.runner.model, "gpt-5.6-terra");

  const missing = await Page.getCard({ id: "K-9999-99" });
  assert.equal(missing.ok, false);
  assert.equal(missing.field, "id");
  assert.match(missing.reason, /K-9999-99/);
  assert.equal((await Page.getCard({ id: "" })).field, "id");
  assert.equal((await Page.getCard({})).field, "id");

  const actions = await registry();
  assert.throws(() => actions.prepare({ kind: "action", action: refOf(actions, "get_card"), arguments: { id: "x".repeat(21) } }), /Invalid arguments\.id/);
  assert.throws(() => actions.prepare({ kind: "action", action: refOf(actions, "get_card"), arguments: {} }), /Missing arguments\.id/);
});

test("role_profile describes a role with its runner, workload and QA score", async () => {
  const infra = await Page.roleProfile({ role: "infra" });
  assert.equal(infra.ok, true);
  assert.equal(infra.role, "infra");
  assert.equal(infra.name, "Radish Kungya", "Names go through the UI language dictionary.");
  assert.equal(infra.provider, "Anthropic");
  assert.equal(infra.fallback, "codex · gpt-5.6-terra");
  assert.deepEqual(infra.runner, { runner: "claude", label: "Claude Code", model: "claude-sonnet-4-5", source: "saved role default" });
  assert.deepEqual(infra.profileDefault, { runner: "claude", model: "claude-sonnet-4-5" });
  assert.equal(infra.duties.length, 3);
  assert.deepEqual({ open: infra.cards.open, done: infra.cards.done, total: infra.cards.total }, { open: 3, done: 2, total: 5 });
  assert.equal(infra.cards.recent.length, 4);
  assert.equal(infra.qa.passRate, 96);
  assert.equal(infra.qa.score, 96);
  assert.equal(infra.qa.grade, "A");

  const bad = await Page.roleProfile({ role: "hr" });
  assert.equal(bad.ok, false);
  assert.equal(bad.field, "role");
  const actions = await registry();
  assert.throws(() => actions.prepare({ kind: "action", action: refOf(actions, "get_role_profile"), arguments: { role: "hr" } }), /Invalid arguments\.role/);
});

test("qa_report gives coverage against the gate, categories, role rates, scores and checklist", async () => {
  const report = await Page.qaReport();
  assert.equal(report.ok, true);
  assert.deepEqual(report.coverage, { total: 48, passed: 44, failed: 4, percent: 92, gate: 80, pass: true });
  assert.equal(report.byCategory.length, 4);
  assert.deepEqual(report.byCategory.map((c) => c.category.length > 0), [true, true, true, true]);
  assert.equal(report.byAgent.length, 5);
  assert.equal(report.byAgent.find((a) => a.role === "qa").passRate, 94);
  assert.equal(report.trend.at(-1), 92);
  assert.equal(report.evaluation.average, 91);
  assert.equal(report.evaluation.board.length, 5);
  assert.equal(report.evaluation.board.find((b) => b.role === "pm").score, 94);
  assert.equal(report.checklist.total, 12);
  assert.equal(report.checklist.done, 9);
  assert.equal(report.checklist.items.find((c) => c.id === "c4").done, false);
  assert.equal(report.checklist.items.find((c) => c.id === "c10").done, true);

  const actions = await registry();
  const viaTool = await readViaRegistry(actions, "get_qa_report", {});
  assert.equal(viaTool.coverage.percent, 92);
});

test("reports lists cron jobs and the briefing, reads one run, and refuses bad job or run", async () => {
  const listed = await Page.reports({});
  assert.equal(listed.ok, true);
  assert.deepEqual(listed.cron.map((j) => j.id), ["daily-briefing", "qa-eval", "coral-health", "weekly-report"]);
  assert.equal(listed.cron[2].lastStatus, "error");
  assert.ok(listed.cron[2].lastError.length > 0);
  assert.equal(listed.cron[3].enabled, false);
  assert.equal(listed.cron[0].runs.length, 3);
  assert.ok(listed.briefing.text.includes("[Yesterday]"));
  assert.ok(listed.briefing.blocker.includes("K-1209-12"));
  assert.equal(listed.run, undefined);

  const one = await Page.reports({ job: "daily-briefing", run: "2026-12-10-0805.md" });
  assert.equal(one.ok, true);
  assert.equal(one.run.job, "daily-briefing");
  assert.equal(one.run.file, "2026-12-10-0805.md");
  assert.equal(one.run.ts, "2026-12-10 08:05");
  assert.ok(one.run.text.includes("K-1209-13"));
  assert.ok(one.run.text.includes("K-1209-12"));

  const jobOnly = await Page.reports({ job: "qa-eval" });
  assert.equal(jobOnly.ok, true);
  assert.equal(jobOnly.cron.length, 4);
  assert.equal(jobOnly.run, undefined);

  const badJob = await Page.reports({ job: "hourly-ping" });
  assert.equal(badJob.ok, false);
  assert.equal(badJob.field, "job");
  const runOnly = await Page.reports({ run: "2026-12-10-0805.md" });
  assert.equal(runOnly.ok, false);
  assert.equal(runOnly.field, "job");
  const badRun = await Page.reports({ job: "daily-briefing", run: "2030-01-01-0000.md" });
  assert.equal(badRun.ok, false);
  assert.equal(badRun.field, "run");

  const actions = await registry();
  assert.throws(() => actions.prepare({ kind: "action", action: refOf(actions, "get_reports"), arguments: { job: "hourly-ping" } }), /Invalid arguments\.job/);
  const viaTool = await readViaRegistry(actions, "get_reports", { job: "coral-health", run: "2026-12-10-1250.md" });
  assert.equal(viaTool.ok, true);
  assert.ok(viaTool.run.text.includes("3.2"));
  const viaToolRunOnly = await readViaRegistry(actions, "get_reports", { run: "2026-12-10-0805.md" });
  assert.equal(viaToolRunOnly.ok, false);
  assert.equal(viaToolRunOnly.field, "job");
});

test("radio returns threads and the latest thread, and a chosen thread by key or name", async () => {
  const latest = await Page.radio({});
  assert.equal(latest.ok, true);
  assert.deepEqual(latest.threads.map((t) => t.thread).sort(), ["#work", "K-1208-02", "K-1209-14", "K-1210-29"]);
  assert.equal(latest.thread, "K-1209-14", "Without a thread the latest thread is returned.");
  assert.equal(latest.messages.length, 6);
  assert.equal(latest.messages[0].ts, "2026-12-09 15:12");
  assert.equal(latest.messages.at(-1).ts, "2026-12-10 12:55");
  assert.ok(latest.messages.every((m) => typeof m.agent === "string" && typeof m.content === "string" && m.thread === "K-1209-14"));
  assert.ok(latest.messages.some((m) => m.content.includes("URGENT")));

  const work = await Page.radio({ thread: "#work" });
  assert.equal(work.ok, true);
  assert.equal(work.messages.length, 2);
  assert.deepEqual(work.messages.map((m) => m.agent), ["ops", "ops"]);

  const byName = await Page.radio({ thread: "K-1209-14 페이지 UI" });
  assert.equal(byName.ok, true);
  assert.equal(byName.thread, "K-1209-14");

  const unknown = await Page.radio({ thread: "no-such-thread" });
  assert.equal(unknown.ok, false);
  assert.equal(unknown.field, "thread");

  const actions = await registry();
  assert.throws(() => actions.prepare({ kind: "action", action: refOf(actions, "get_radio"), arguments: { thread: "x".repeat(61) } }), /Invalid arguments\.thread/);
});

test("runner_settings lists the runner catalog, saved role defaults, overrides and sessions", async () => {
  const settings = await Page.runnerSettings();
  assert.equal(settings.ok, true);
  assert.equal(settings.testCommand, "python -B -m unittest discover -v");
  assert.deepEqual(settings.runners.map((r) => r.id), ["claude", "codex", "hermes"]);
  assert.equal(settings.runners.find((r) => r.id === "claude").models.length, 3);
  assert.equal(settings.runners.find((r) => r.id === "hermes").models.length, 0);
  assert.equal(settings.roles.length, 5);
  const pm = settings.roles.find((r) => r.role === "pm");
  assert.equal(pm.runner, "claude");
  assert.equal(pm.runnerLabel, "Claude Code");
  assert.equal(pm.model, "claude-opus-4-6");
  const dev = settings.roles.find((r) => r.role === "dev");
  assert.equal(dev.runner, "codex");
  assert.equal(dev.model, "gpt-6-astra");
  assert.deepEqual(settings.taskOverrides.map((t) => t.id).sort(), ["K-1209-14", "K-1209-16"]);
  assert.equal(settings.taskOverrides.find((t) => t.id === "K-1209-14").model, "gpt-5.6-terra");
  assert.deepEqual(settings.linkedSessions.map((s) => s.task).sort(), ["K-1209-14", "K-1209-16"]);
  assert.equal(settings.sessions.length, 3);
  assert.equal(settings.sessions.find((s) => s.id === "sess-4c07").model, "claude-haiku-4-5");
});

test("read actions leave the page and its data unchanged", async () => {
  const beforePage = document.snapshot();
  await Page.state();
  await Page.listCards({ limit: 5 });
  await Page.getCard({ id: "K-1209-18" });
  await Page.roleProfile({ role: "qa" });
  await Page.qaReport();
  await Page.reports({ job: "daily-briefing", run: "2026-12-10-0805.md" });
  await Page.radio({ thread: "#work" });
  await Page.runnerSettings();
  assert.deepEqual(document.snapshot(), beforePage);
});

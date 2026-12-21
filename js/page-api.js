/* page-api.js — 에이전트 도구가 부르는 "페이지 객체"
 *
 * 화면 버튼과 같은 데이터 계층(window.AHMock)을 쓰고, 호출이 끝나면
 * window.AHPage.refresh()로 화면을 다시 그린다. 비즈니스 규칙을 새로 만들지 않고
 * AHMock.route()가 이미 가진 규칙(카드 상태 전이, 지시서 분해, 실행기 저장, 체크리스트,
 * 무전)을 그대로 호출한다. 이 계층은 인자 검증과 거부 문구만 맡는다.
 *
 * 모든 반환은 {ok:true, ...} 또는 {ok:false, reason, field?}이다. 예외를 던지지 않는다.
 */
import { WorkspaceView, ROLES, STATUSES, PRIORITIES, ROLE_LABEL } from "./workspace-view.js";

const PRIORITY_LABEL = { "보통": "Normal", "높음": "High", "급함": "Urgent" };

function api() {
  return window.AHMock;
}

/** 문자열을 지금 화면 언어로 옮긴다. */
function tr(value) {
  if (typeof value !== "string" || !value) return value;
  try {
    const i18n = window.AHI18N;
    if (i18n && typeof i18n.t === "function") return i18n.t(value);
  } catch (error) {
    // 번역기가 없으면 원문 그대로.
  }
  return value;
}

function currentLang() {
  try {
    return (window.AHI18N && window.AHI18N.lang) || "en";
  } catch (error) {
    return "en";
  }
}

/** 페이지에만 있는 사실(저장소·소개 페이지·로컬 실행 명령·파트너 링크). */
export function pageFacts() {
  const base = (typeof document !== "undefined" && document.baseURI) || "https://kdkrkwhr.github.io/agent-hub-workspace/";
  let partnerHref = "";
  try {
    const el = document.getElementById("partner-link");
    if (el && typeof el.getAttribute === "function") partnerHref = el.getAttribute("href") || "";
  } catch (error) {
    partnerHref = "";
  }
  let intro = "intro.html";
  try {
    intro = new URL("intro.html", base).href;
  } catch (error) {
    intro = base + "intro.html";
  }
  return {
    notice: "Sample data from the example project library-search. This is a static demo: no Claude Code or Codex run starts here and nothing on the visitor's computer is touched.",
    repo: "https://github.com/kdkrkwhr/agent-hub-workspace",
    intro: intro,
    runCommand: "python local/app.py",
    localUrl: "http://localhost:5000",
    partner: {
      label: "Agent Customs",
      url: partnerHref || "https://montbaga.github.io/agent-customs/",
      network: "https://montbaga.github.io/agent-customs/agent_customs",
    },
  };
}

/** 지금 상태로 결과 모양을 만드는 WorkspaceView. */
function view() {
  return new WorkspaceView(api().state(), {
    t: tr,
    lang: currentLang(),
    page: pageFacts(),
    now: new Date(),
  });
}

/** AHMock을 거치지 않는 도우미: 같은 규칙으로 현재 상태에서 실행기 이름을 찾는다. */
function runnerName(key) {
  const models = (api().state().models || {});
  return models[key] ? tr(models[key].label) : (key || "");
}

/** 도구 호출 뒤 화면을 다시 그린다. 페이지가 아직 안 떴으면 조용히 넘어간다. */
async function refresh() {
  const page = window.AHPage;
  if (page && typeof page.refresh === "function") {
    try {
      await page.refresh();
    } catch (error) {
      console.error("Agent Hub page refresh failed", error);
    }
  }
}

function copy(value) {
  return JSON.parse(JSON.stringify(value));
}

/* ── 스키마 enum에 쓰는 카탈로그 값 (등록 시점에 계산) ─────────────── */

export function roleIds() {
  return ROLES.slice();
}

export function statusIds() {
  return STATUSES.slice();
}

export function priorities() {
  return PRIORITIES.slice();
}

/** 실행기 키 + "" (미지정). */
export function runnerIds() {
  const models = (api() && api().state().models) || {};
  return Object.keys(models).concat([""]);
}

export function jobIds() {
  const cron = (api() && api().state().cron) || [];
  return cron.map((j) => j.id);
}

export function checklistIds() {
  const list = (api() && api().state().qaChecklist) || [];
  return list.map((c) => c.id);
}

/* ── 읽기 8개 ──────────────────────────────────────────────────── */

/** 읽기: 워크스페이스 한눈에 보기 + 페이지 사실. */
export async function state() {
  return view().state();
}

/** 읽기: 카드 목록. */
export async function listCards(args = {}) {
  return view().listCards(copy(args || {}));
}

/** 읽기: 카드 상세. */
export async function getCard(args = {}) {
  return view().getCard(copy(args || {}));
}

/** 읽기: 역할 프로필. */
export async function roleProfile(args = {}) {
  return view().roleProfile(copy(args || {}));
}

/** 읽기: QA 보고서. */
export async function qaReport() {
  return view().qaReport();
}

/** 읽기: cron 목록·Ops 브리핑·특정 실행의 본문. */
export async function reports(args = {}) {
  const v = view();
  const out = v.reports(copy(args || {}));
  if (!out.ok || !out.runRequest) return out;
  const { job, run } = out.runRequest;
  delete out.runRequest;
  const res = await api().get(`/api/cron-output?id=${encodeURIComponent(job)}&run=${encodeURIComponent(run)}`);
  if (!res || !res.text) {
    return {
      ok: false,
      reason: tr((res && res.error) || "The run output is not available."),
      field: "run",
    };
  }
  out.run = { job: job, file: run, ts: res.ts || "", text: tr(res.text) };
  return out;
}

/** 읽기: 에이전트 무전. */
export async function radio(args = {}) {
  return view().radio(copy(args || {}));
}

/** 읽기: 실행기 설정·모델 카탈로그·세션. */
export async function runnerSettings() {
  return view().runnerSettings();
}

/* ── 쓰기 3개 (페이지에서 되돌릴 수 있음, 대화상자 없음) ─────────── */

/** 쓰기: 카드 상태 변경. */
export async function setCardStatus(args = {}) {
  const input = args || {};
  if (typeof input.id !== "string" || !input.id.trim()) {
    return { ok: false, reason: "A card ID is required. Use list_cards to find one.", field: "id" };
  }
  if (!STATUSES.includes(input.status)) {
    return { ok: false, reason: `Unknown status "${input.status}". Use one of: ${STATUSES.join(", ")}.`, field: "status" };
  }
  const st = api().state();
  const card = (st.cards || []).find((c) => c.id === input.id);
  if (!card) {
    return { ok: false, reason: `No card found with ID "${input.id}". Use list_cards to see the current card IDs.`, field: "id" };
  }
  if (card.status === input.status) {
    return { ok: false, reason: `Card ${input.id} is already "${input.status}".`, field: "status" };
  }
  const before = card.status;
  const res = await api().post("/api/card-status", { id: input.id, status: input.status });
  if (!res || res.error) {
    return { ok: false, reason: tr((res && res.error) || "The page refused this change."), field: "id" };
  }
  await refresh();
  return {
    ok: true,
    card: {
      id: card.id,
      title: tr(card.title),
      assignee: card.assignee,
      status: card.status,
      previousStatus: before,
      priority: card.priority || "보통",
    },
    message: `Card ${card.id} moved from ${before} to ${card.status}.`,
  };
}

/** 쓰기: 역할 기본 실행기·모델 저장. */
export async function setRunner(args = {}) {
  const input = args || {};
  if (!ROLES.includes(input.role)) {
    return { ok: false, reason: `Unknown role "${input.role}". Use one of: ${ROLES.join(", ")}.`, field: "role" };
  }
  const models = api().state().models || {};
  const runners = Object.keys(models).concat([""]);
  if (typeof input.runner !== "string" || !runners.includes(input.runner)) {
    return { ok: false, reason: `Unknown runner "${input.runner}". Use one of: ${Object.keys(models).join(", ")} (or "" for none).`, field: "runner" };
  }
  const model = input.model === undefined ? "" : String(input.model).trim();
  if (input.runner === "" && model) {
    return { ok: false, reason: "Pick a runner before setting a model.", field: "model" };
  }
  if (input.runner === "hermes" && model) {
    return { ok: false, reason: "Hermes uses its runner's default model. Leave model out for hermes.", field: "model" };
  }
  if (input.runner && model) {
    const options = ((models[input.runner] && models[input.runner].options) || []).map((o) => o.id);
    if (!options.includes(model)) {
      return {
        ok: false,
        reason: `Runner "${input.runner}" has no model "${model}". Use one of: ${options.join(", ")}, or leave model out for the runner default.`,
        field: "model",
      };
    }
  }
  const value = input.runner === "" ? null : (model ? { runner: input.runner, model } : { runner: input.runner });
  const res = await api().post("/api/runner-settings", { group: "roles", key: input.role, value });
  if (!res || !res.settings) {
    return { ok: false, reason: "The page refused this setting.", field: "role" };
  }
  await refresh();
  const saved = res.settings.roles[input.role] || null;
  return {
    ok: true,
    role: input.role,
    setting: {
      runner: saved ? saved.runner : "",
      runnerLabel: saved ? runnerName(saved.runner) : "",
      model: saved ? saved.model || "" : "",
    },
    message: saved
      ? `Saved ${ROLE_LABEL[input.role]} runner: ${runnerName(saved.runner)}${saved.model ? " · " + saved.model : " · runner default model"}.`
      : `Cleared ${ROLE_LABEL[input.role]} default runner.`,
  };
}

/** 쓰기: QA 체크리스트 항목 하나를 켜거나 끈다. */
export async function toggleChecklist(args = {}) {
  const input = args || {};
  if (typeof input.id !== "string" || !input.id) {
    return { ok: false, reason: "A checklist item ID is required. Use website_get_qa_report to see the items.", field: "id" };
  }
  if (typeof input.done !== "boolean") {
    return { ok: false, reason: "done must be true to check the item or false to clear it.", field: "done" };
  }
  const list = copy(api().state().qaChecklist || []);
  const item = list.find((c) => c.id === input.id);
  if (!item) {
    return { ok: false, reason: `No checklist item with ID "${input.id}". Use website_get_qa_report to see the items.`, field: "id" };
  }
  const was = Boolean(item.done);
  item.done = input.done;
  const res = await api().post("/api/qa-checklist", list);
  if (res && res.error) {
    return { ok: false, reason: tr(res.error), field: "id" };
  }
  await refresh();
  const doneCount = list.filter((c) => c.done).length;
  return {
    ok: true,
    item: { id: item.id, text: tr(item.text), category: tr(item.cat || ""), done: input.done },
    changed: was !== input.done,
    doneCount: doneCount,
    total: list.length,
    message: `Checklist item ${item.id} is now ${input.done ? "checked" : "unchecked"} (${doneCount}/${list.length} checked).`,
  };
}

/* ── 되돌릴 수 없음 2개 (실행 전에 사이트 확인 대화상자) ───────────── */

/**
 * register_brief 인자 검증(읽기 전용). site.js 확인 대화상자와 실행 함수가 같이 쓴다.
 * 거부는 {ok:false, reason, field}, 통과는 대화상자에 보여 줄 세부 값.
 */
export function checkRegisterBrief(args = {}) {
  const input = args || {};
  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (typeof input.title !== "string" || !title) {
    return { ok: false, reason: "A brief needs a title of 1 to 80 characters.", field: "title" };
  }
  if (title.length > 80) {
    return { ok: false, reason: "The title must be 80 characters or fewer.", field: "title" };
  }
  const body = typeof input.body === "string" ? input.body.trim() : "";
  if (typeof input.body !== "string" || !body) {
    return { ok: false, reason: "A brief needs a body of 1 to 2000 characters.", field: "body" };
  }
  if (body.length > 2000) {
    return { ok: false, reason: "The body must be 2000 characters or fewer.", field: "body" };
  }
  const priority = input.priority === undefined ? "보통" : input.priority;
  if (!PRIORITIES.includes(priority)) {
    return { ok: false, reason: `Unknown priority "${input.priority}". Use one of: ${PRIORITIES.join(", ")}.`, field: "priority" };
  }
  const mode = input.mode === undefined ? "pm" : input.mode;
  if (!ROLES.includes(mode)) {
    return { ok: false, reason: `Unknown mode "${input.mode}". Use one of: ${ROLES.join(", ")}.`, field: "mode" };
  }
  return {
    ok: true,
    title: title,
    body: body,
    priority: priority,
    priorityLabel: PRIORITY_LABEL[priority] || priority,
    mode: mode,
    modeLabel: mode === "pm"
      ? "PM splits it into cards (breakdown card + Dev card + QA card)"
      : `Assigned straight to ${ROLE_LABEL[mode]}`,
    cardsExpected: mode === "pm" ? 3 : 1,
  };
}

/** 되돌릴 수 없음: 지시서를 카드로 등록한다. */
export async function registerBrief(args = {}) {
  const check = checkRegisterBrief(args);
  if (!check.ok) return check;
  const res = await api().post("/api/kanban", {
    title: check.title,
    body: check.body,
    mode: check.mode,
    priority: check.priority,
  });
  if (!res || res.error) {
    return { ok: false, reason: tr((res && res.error) || "The page refused this brief."), field: "title" };
  }
  await refresh();
  const created = (res.cards || []).map((c) => ({
    id: c.id,
    title: tr(c.title),
    assignee: c.assignee,
    status: c.status,
    priority: c.priority || "보통",
  }));
  const ids = created.map((c) => `${c.id} (${c.assignee})`).join(", ");
  return {
    ok: true,
    count: created.length,
    created: created,
    message: check.mode === "pm"
      ? `Registered the brief. PM split it into ${created.length} cards: ${ids}.`
      : `Registered the brief as one card: ${ids}.`,
  };
}

/**
 * post_radio_message 인자 검증(읽기 전용). site.js 확인 대화상자와 실행 함수가 같이 쓴다.
 */
export function checkPostRadioMessage(args = {}) {
  const input = args || {};
  const text = typeof input.text === "string" ? input.text.trim() : "";
  if (typeof input.text !== "string" || !text) {
    return { ok: false, reason: "A radio message needs text of 1 to 200 characters.", field: "text" };
  }
  if (text.length > 200) {
    return { ok: false, reason: "The radio message must be 200 characters or fewer.", field: "text" };
  }
  if (!Array.isArray(input.recipients) || input.recipients.length < 1 || input.recipients.length > 2) {
    return { ok: false, reason: "Pick one or two recipient roles.", field: "recipients" };
  }
  const bad = input.recipients.find((r) => !ROLES.includes(r));
  if (bad !== undefined) {
    return { ok: false, reason: `Unknown role "${bad}". Use one of: ${ROLES.join(", ")}.`, field: "recipients" };
  }
  const coral = (api() && api().state().coral) || [];
  let thread = null;
  let threadName = "";
  if (input.thread === undefined || input.thread === "") {
    thread = `dm-${Date.now().toString(36)}`;
    threadName = `Assistant → ${input.recipients.map((r) => ROLE_LABEL[r]).join(", ")}`;
  } else if (typeof input.thread !== "string") {
    return { ok: false, reason: "thread must be a thread key from the threads list.", field: "thread" };
  } else {
    const found = coral.find((m) => m.thread === input.thread || m.threadName === input.thread);
    if (!found) {
      return { ok: false, reason: `Unknown thread "${input.thread}". Use a thread key from website_get_radio.`, field: "thread" };
    }
    thread = found.thread;
    threadName = found.threadName || found.thread;
  }
  return {
    ok: true,
    text: text,
    recipients: input.recipients.slice(),
    recipientsLabel: input.recipients.map((r) => ROLE_LABEL[r]).join(", "),
    thread: thread,
    threadName: threadName,
    isNewThread: input.thread === undefined || input.thread === "",
  };
}

/** 되돌릴 수 없음: 에이전트 무전 발신. 보낸 사실까지만 반환한다(답장은 get_radio로 읽는다). */
export async function postRadioMessage(args = {}) {
  const check = checkPostRadioMessage(args);
  if (!check.ok) return check;
  const res = await api().post("/api/coral", {
    thread: check.thread,
    threadName: check.threadName,
    text: check.text,
    agents: check.recipients,
  });
  if (!res || res.error || !res.message) {
    return { ok: false, reason: tr((res && res.error) || "The page refused this message."), field: "text" };
  }
  await refresh();
  const msg = res.message;
  return {
    ok: true,
    message: {
      thread: msg.thread,
      threadName: tr(msg.threadName || msg.thread),
      ts: msg.ts,
      agent: "user",
      text: tr(msg.content),
      recipients: msg.mentions || check.recipients,
    },
    sent: `Sent on thread ${check.thread} to ${check.recipientsLabel}. The roles do not answer on their own; read website_get_radio to see the thread.`,
  };
}

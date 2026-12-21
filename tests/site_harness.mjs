// Builds a DOM stand-in and loads the demo page scripts the way index.html does
// (js/i18n.js → js/mock-data.js → js/mock-api.js → js/app-live.js), so the Node tests
// drive the real page data layer, the real page UI and the real page API.
//
// One page per test file, like one browser tab. Tests in a file run in order and share
// this page, so restore state a test changes, or leave the changes until the end.
import { readFile } from "node:fs/promises";
import { StubDocument } from "./stub_document.mjs";
import { StubElement } from "./stub_element.mjs";
import { StubOption } from "./stub_option.mjs";

// The page's address in these tests. StubDocument uses it for document.URL and baseURI.
export const BASE = "http://localhost:8080";
export const NETWORK_NAME = "agent_hub";

let loaded = null;

/**
 * Run one of the page's classic scripts with the stand-in window and document.
 *
 * :param text: The script text.
 */
function runScript(text) {
  new Function("window", "document", text)(globalThis.window, globalThis.document);
}

/**
 * Wait for the page's first load() (17 mock requests) to render the dashboard.
 */
async function waitForFirstRender() {
  for (let i = 0; i < 60; i += 1) {
    if (document.getElementById("k-count").textContent !== "") {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

/**
 * Load the stand-in document and the page scripts. Safe to call more than once.
 *
 * :return: {html, document, window}.
 */
export async function loadSite() {
  if (loaded) {
    return loaded;
  }
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const document = StubDocument.fromHtml(html, `${BASE}/`);
  globalThis.document = document;
  globalThis.Option = StubOption;
  // The page scripts read window.AH_DATA, window.AHMock and set window.AHPage and
  // window.AHI18N. In a browser window is the global; here it is a plain stand-in so that
  // site.js's browser guard (window.document === document) stays false in Node.
  const window = {};
  window.addEventListener = () => {};
  globalThis.window = window;
  globalThis.location = { hash: "" };
  globalThis.history = { replaceState() {} };

  // Selectors app-live.js searches for. The stand-in cannot search the page, so give it
  // the matches it uses while it renders. Each role's filter bar is marked as already
  // built, so renderAll leaves it alone (the tests call the actions, not the filter chips).
  document.provide(".main", [new StubElement("main")]);
  document.provide(".navbtn", []);
  document.provide(".view", []);
  document.provide(".subtab", []);
  const boxes = [];
  for (const role of ["pm", "dev", "infra", "qa", "ops"]) {
    const box = new StubElement("div");
    box.dataset.built = "1";
    document.provide(`.filters[data-filters="${role}"]`, [box]);
    boxes.push(box);
  }
  document.provide(".filters[data-filters]", boxes);
  document.getElementById("coral-role-filter").provide(".chip-btn", []);
  document.getElementById("coral-recips").provide(".recip", []);

  // js/i18n.js: keep readyState "loading" while it loads, so its boot() (which walks a
  // real DOM and starts a MutationObserver) is deferred and never runs in Node. The
  // dictionary and window.AHI18N.t / .lang are ready right away.
  document.readyState = "loading";
  runScript(await readFile(new URL("../js/i18n.js", import.meta.url), "utf8"));

  // The mock data layer and the page UI start at once (readyState is "complete").
  document.readyState = "complete";
  runScript(await readFile(new URL("../js/mock-data.js", import.meta.url), "utf8"));
  runScript(await readFile(new URL("../js/mock-api.js", import.meta.url), "utf8"));
  runScript(await readFile(new URL("../js/app-live.js", import.meta.url), "utf8"));
  await waitForFirstRender();
  loaded = { html, document, window };
  return loaded;
}

/**
 * Put placeholder text in every element the page renders into, so a test can see that a
 * call refreshed the page (as the template's tests do before each call).
 *
 * :param ids: The element ids to overwrite.
 */
export function scramble(ids) {
  for (const id of ids) {
    document.getElementById(id).textContent = "(stale)";
    document.getElementById(id).innerHTML = "(stale)";
  }
}

/**
 * Clear the recorded focus flags, so a test can see what one call focuses.
 */
export function clearFocus() {
  for (const element of document.elements.values()) {
    element.focused = false;
  }
}

/**
 * List the ids of the page elements that page code focused since clearFocus().
 *
 * :return: Their ids.
 */
export function focusedIds() {
  const ids = [];
  for (const [id, element] of document.elements) {
    if (element.focused) {
      ids.push(id);
    }
  }
  return ids;
}

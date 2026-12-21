// The actions this site shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. Only the names in the manifest's "actions.agentTools" reach a partner's agents.
//
// This demo's data is sample data that the public page already shows (the library-search
// example project), so its four reads are shared with every site ("*"). The bridge frame
// has no AHMock, so it reads the snapshot the build script writes from js/mock-data.js
// (scripts/export-demo-snapshot.mjs). The page and the bridge shape their answers with
// the same WorkspaceView, so a read returns the same shape whichever side runs it.
import { WorkspaceView, ROLES, STATUSES } from "../js/workspace-view.js";
import { trustedHtml } from "../runtime/trusted-types.js";

/** Every site on the web: these reads return only the sample data the public page shows. */
const EVERY_SITE = ["*"];

const SNAPSHOT_URL = new URL("../data/workspace.snapshot.json", import.meta.url).href;
const PAGE_URL = new URL("../index.html", import.meta.url).href;

let snapshotPromise = null;

/** Load the demo snapshot once per bridge frame. */
function loadSnapshot() {
  if (!snapshotPromise) {
    snapshotPromise = fetch(SNAPSHOT_URL).then((response) => {
      if (!response.ok) {
        throw new Error(`The workspace snapshot answered ${response.status}.`);
      }
      return response.json();
    }).then((doc) => doc.data);
  }
  return snapshotPromise;
}

/** Read the partner link from the page's HTML, so the link comes from the page itself. */
async function partnerHref() {
  const fallback = "https://montbaga.github.io/agent-customs/";
  if (typeof DOMParser === "undefined") {
    return fallback;
  }
  try {
    const response = await fetch(PAGE_URL);
    if (!response.ok) return fallback;
    const page = new DOMParser().parseFromString(trustedHtml(await response.text()), "text/html");
    const link = page.querySelector("#partner-link");
    return (link && link.getAttribute("href")) || fallback;
  } catch (error) {
    return fallback;
  }
}

async function view() {
  const data = await loadSnapshot();
  const href = await partnerHref();
  return new WorkspaceView(data, {
    t: (s) => s,
    lang: "en",
    now: new Date(),
    page: {
      notice: "Sample data from the example project library-search. This is a static demo: no Claude Code or Codex run starts here and nothing on the visitor's computer is touched.",
      repo: "https://github.com/kdkrkwhr/agent-hub-workspace",
      intro: new URL("../intro.html", import.meta.url).href,
      runCommand: "python local/app.py",
      localUrl: "http://localhost:5000",
      partner: {
        label: "Agent Customs",
        url: href,
        network: "https://montbaga.github.io/agent-customs/agent_customs",
      },
    },
  });
}

/**
 * Shares this site's reads with the partner sites that call its network.
 */
class BridgeActions {
  /**
   * Register the shared reads.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.workspaceStateAction());
    actions.register(BridgeActions.listCardsAction());
    actions.register(BridgeActions.getCardAction());
    actions.register(BridgeActions.roleProfileAction());
  }

  /** Read: the workspace at a glance, page facts included. */
  static workspaceStateAction() {
    return {
      name: "get_workspace_state",
      description:
        "Read the Agent Hub demo workspace's project, today's date, card counts by role and status, the blocked cards, and the page's own facts (sample-data notice, repository, local run command, Agent Customs link). Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: BridgeActions.state,
    };
  }

  /** Read: cards, optionally filtered. */
  static listCardsAction() {
    return {
      name: "list_cards",
      description:
        "List the demo workspace's cards, filtered by owner role, status or a text query. Returns id, title, owner, status, priority and why a card is blocked. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          assignee: { type: "string", enum: ROLES.slice(), description: "Owner role to filter by. Leave out for every role." },
          status: { type: "string", enum: STATUSES.slice(), description: "Card state to filter by. Leave out for every state." },
          query: { type: "string", maxLength: 80, description: "Text to find in a card's title or description." },
          limit: { type: "integer", minimum: 1, maximum: 50, description: "How many cards to return. Default 20." },
        },
      },
      execute: BridgeActions.listCards,
    };
  }

  /** Read: one card with its steps, log and report. */
  static getCardAction() {
    return {
      name: "get_card",
      description:
        "Read one demo workspace card: its steps, log lines, result report (summary, changed files, test result) and the runner it would use. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: { type: "string", maxLength: 20, description: "Card ID from list_cards or get_workspace_state." },
        },
      },
      execute: BridgeActions.getCard,
    };
  }

  /** Read: one role's profile and workload. */
  static roleProfileAction() {
    return {
      name: "get_role_profile",
      description:
        "Read what one demo workspace role is for: its display name, identity, working tone, duties, provider, runner, model, fallback runner, open card count and QA pass rate. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["role"],
        properties: {
          role: { type: "string", enum: ROLES.slice(), description: "The role to describe." },
        },
      },
      execute: BridgeActions.roleProfile,
    };
  }

  static async state() {
    return (await view()).state();
  }

  static async listCards(args = {}) {
    return (await view()).listCards(args || {});
  }

  static async getCard(args = {}) {
    return (await view()).getCard(args || {});
  }

  static async roleProfile(args = {}) {
    return (await view()).roleProfile(args || {});
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
export { BridgeActions };

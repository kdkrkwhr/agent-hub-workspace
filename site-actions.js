// Registers this website's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps a function in js/page-api.js, which in turn calls the page's own data
// layer (window.AHMock) and asks the page to re-render (window.AHPage.refresh). The page's
// buttons and the agent therefore go through one set of rules and one state.
//
// Operations return {ok: false, reason, field} when they refuse input, before changing
// anything. A throw is reported to the agent as "unknown".
import * as Page from "./js/page-api.js";

/**
 * Describes the workspace's operations as actions the agents can call.
 */
class SiteActions {
  static registerActions(actions) {
    for (const definition of [
      SiteActions.workspaceStateAction(),
      SiteActions.listCardsAction(),
      SiteActions.getCardAction(),
      SiteActions.roleProfileAction(),
      SiteActions.qaReportAction(),
      SiteActions.reportsAction(),
      SiteActions.radioAction(),
      SiteActions.runnerSettingsAction(),
      SiteActions.setCardStatusAction(),
      SiteActions.setRunnerAction(),
      SiteActions.toggleChecklistAction(),
      SiteActions.registerBriefAction(),
      SiteActions.postRadioMessageAction(),
    ]) {
      actions.register(definition);
    }
  }

  /** The five roles, and the card states the page can show. */
  static roles() {
    return Page.roleIds();
  }

  static statuses() {
    return Page.statusIds();
  }

  /** Read: the workspace at a glance, page facts included. */
  static workspaceStateAction() {
    return {
      name: "get_workspace_state",
      description:
        "Read this demo workspace's project, today's date, card counts by role and status, the blocked cards, and the page's own facts (sample-data notice, repository, local run command, Agent Customs link). Call it before answering about the workspace, and again in each turn that needs current numbers.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: Page.state,
    };
  }

  /** Read: cards, optionally filtered. */
  static listCardsAction() {
    return {
      name: "list_cards",
      description:
        "List workspace cards, newest first, filtered by owner role, status or a text query. Returns id, title, owner, status, priority and why it is blocked. Call it to find the card the visitor means before reading or changing one.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          assignee: {
            type: "string",
            enum: SiteActions.roles(),
            description: "Owner role to filter by. Leave out for every role.",
          },
          status: {
            type: "string",
            enum: SiteActions.statuses(),
            description: "Card state to filter by. Leave out for every state.",
          },
          query: {
            type: "string",
            maxLength: 80,
            description: "Text to find in a card's title or description.",
          },
          limit: {
            type: "integer",
            minimum: 1,
            maximum: 50,
            description: "How many cards to return. Default 20.",
          },
        },
      },
      execute: Page.listCards,
    };
  }

  /** Read: one card with its steps, log and report. */
  static getCardAction() {
    return {
      name: "get_card",
      description:
        "Read one card: its steps with their done state, its log lines, its result report (summary, changed files, test result), and the runner this card would use. Call it for any question about what was done or why a card is where it is.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: {
            type: "string",
            maxLength: 20,
            description: "Card ID from website_list_cards or website_get_workspace_state.",
          },
        },
      },
      execute: Page.getCard,
    };
  }

  /** Read: one role's profile and workload. */
  static roleProfileAction() {
    return {
      name: "get_role_profile",
      description:
        "Read what one role is for: its display name, identity, working tone, duties, provider, runner, model, fallback runner, its open card count and its QA pass rate. Call it whenever a question is about a role rather than a card.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["role"],
        properties: {
          role: {
            type: "string",
            enum: SiteActions.roles(),
            description: "The role to describe.",
          },
        },
      },
      execute: Page.roleProfile,
    };
  }

  /** Read: QA numbers. */
  static qaReportAction() {
    return {
      name: "get_qa_report",
      description:
        "Read the QA report: covered, passed and failed counts against the gate, the four test categories, each role's pass rate, the evaluation scores and the checklist items. Call it for any coverage, gate or checklist question.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: Page.qaReport,
    };
  }

  /** Read: cron jobs, one run's body, the Ops briefing. */
  static reportsAction() {
    return {
      name: "get_reports",
      description:
        "Read the scheduled jobs (schedule, state, last and next run, recent runs), the body of one past run, and the current Ops briefing. Call it for report, cron or briefing questions; pass job and run from a previous result to read one run's text.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          job: {
            type: "string",
            enum: Page.jobIds(),
            description: "Job ID, to read one job's runs.",
          },
          run: {
            type: "string",
            maxLength: 40,
            description: "Run file name from that job, such as 2026-12-10-0805.md. Pass job too.",
          },
        },
      },
      execute: Page.reports,
    };
  }

  /** Read: the agent radio. */
  static radioAction() {
    return {
      name: "get_radio",
      description:
        "Read the agent radio: the threads and their messages, oldest first, with the role that wrote each one. Call it before quoting or summarizing a conversation between the roles. Leave out thread for the latest thread.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          thread: {
            type: "string",
            maxLength: 60,
            description: "Thread key from a previous call. Leave out for the latest thread.",
          },
        },
      },
      execute: Page.radio,
    };
  }

  /** Read: runner settings and the model catalog. */
  static runnerSettingsAction() {
    return {
      name: "get_runner_settings",
      description:
        "Read each role's saved runner and model, the runner catalog with its models, per-card overrides, and which sessions are linked. Call it before answering about runners, models or the test command, and again in the turn you change one.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: Page.runnerSettings,
    };
  }

  /** Write: card status, which the page can set back. */
  static setCardStatusAction() {
    return {
      name: "set_card_status",
      description:
        "Set one card's state on the page. Call it only when the visitor asks for that change, with an ID from website_list_cards. The page repaints at once. Returns the card's new state, or ok false with the reason. Does not start any work.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id", "status"],
        properties: {
          id: {
            type: "string",
            maxLength: 20,
            description: "Card ID to change.",
          },
          status: {
            type: "string",
            enum: SiteActions.statuses(),
            description: "The new state.",
          },
        },
      },
      execute: Page.setCardStatus,
    };
  }

  /** Write: a role's runner and model, reversible from the same panel. */
  static setRunnerAction() {
    return {
      name: "set_runner",
      description:
        "Save one role's default runner and model, the same setting the page's runner panel saves. Call it only when the visitor asks for the change. Pass an empty runner to clear the default; leave model out for a runner with no model list. Returns the saved setting, or ok false with the reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["role", "runner"],
        properties: {
          role: {
            type: "string",
            enum: SiteActions.roles(),
            description: "Role whose default changes.",
          },
          runner: {
            type: "string",
            enum: Page.runnerIds(),
            description: "Runner to use for this role, or \"\" for none.",
          },
          model: {
            type: "string",
            maxLength: 60,
            description: "Model ID from the catalog, when that runner lists models.",
          },
        },
      },
      execute: Page.setRunner,
    };
  }

  /** Write: one checklist item. */
  static toggleChecklistAction() {
    return {
      name: "toggle_checklist_item",
      description:
        "Check or uncheck one QA checklist item on the page. Call it only when the visitor asks. Returns the item and the new checked count, or ok false with the reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id", "done"],
        properties: {
          id: {
            type: "string",
            enum: Page.checklistIds(),
            description: "Checklist item ID from website_get_qa_report.",
          },
          done: {
            type: "boolean",
            description: "true to check it, false to clear it.",
          },
        },
      },
      execute: Page.toggleChecklist,
    };
  }

  /** Irreversible: a brief becomes cards, and the page cannot delete them. */
  static registerBriefAction() {
    return {
      name: "register_brief",
      description:
        "Register a brief in the demo workspace and let it be split into cards. First ask for a title (up to 80 characters) and a short body; call it only when the visitor asks to add work. The browser asks the visitor to confirm before it runs. Returns the new cards, or ok false with the reason.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["title", "body"],
        properties: {
          title: {
            type: "string",
            maxLength: 80,
            description: "Short name of the work, as the visitor gave it.",
          },
          body: {
            type: "string",
            maxLength: 2000,
            description: "What the work is, in the visitor's words.",
          },
          priority: {
            type: "string",
            enum: Page.priorities(),
            description: "Priority label the page shows (보통, 높음, 급함). Default is 보통 (Normal).",
          },
          mode: {
            type: "string",
            enum: SiteActions.roles(),
            description: "pm has PM split it into cards for several roles; another role assigns it straight to that role.",
          },
        },
      },
      execute: Page.registerBrief,
    };
  }

  /** Irreversible: a radio message reaches the roles and cannot be unsent. */
  static postRadioMessageAction() {
    return {
      name: "post_radio_message",
      description:
        "Send a message on the agent radio, the way the page's radio composer does. First ask for the text and who it is for; call it only when the visitor asks to send. The browser asks the visitor to confirm. Never include a real name, email, phone number or access code. Returns what was sent, or ok false with the reason.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text", "recipients"],
        properties: {
          text: {
            type: "string",
            maxLength: 200,
            description: "The message, in the visitor's words.",
          },
          recipients: {
            type: "array",
            minItems: 1,
            maxItems: 2,
            items: { type: "string", enum: SiteActions.roles() },
            description: "One or two roles that receive it.",
          },
          thread: {
            type: "string",
            maxLength: 60,
            description: "Thread key from website_get_radio. Leave out to start a new thread.",
          },
        },
      },
      execute: Page.postRadioMessage,
    };
  }
}

export function registerActions(actions) {
  SiteActions.registerActions(actions);
}

export { SiteActions };

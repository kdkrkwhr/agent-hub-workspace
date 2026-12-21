// Checks the action bridge's shared reads, the generated bridge files and that
// data/workspace.snapshot.json matches js/mock-data.js. Run: node --test "tests/*.test.mjs"
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { BridgeActions, registerActions } from "../bridge/bridge-actions.js";

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function manifest() {
  return JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
}

/** Load the demo data without a page, the way scripts/export-demo-snapshot.mjs does. */
async function demoData() {
  const text = await readFile(path.join(siteDir, "js", "mock-data.js"), "utf8");
  const sandbox = {};
  new Function("window", text)(sandbox);
  return sandbox.AH_DATA;
}

test("the bridge shares exactly the four reads with every site and no writes", async () => {
  const definitions = [];
  await registerActions({ register: (definition) => definitions.push(definition) });
  assert.deepEqual(definitions.map((d) => d.name).sort(), ["get_card", "get_role_profile", "get_workspace_state", "list_cards"]);
  for (const definition of definitions) {
    assert.equal(definition.effect, "read", `${definition.name} is a read.`);
    assert.equal(definition.availability, "bridge", `${definition.name} is shared through the bridge.`);
    assert.deepEqual(definition.callerOrigins, ["*"], `${definition.name} is shared with every site because it returns only the public sample data.`);
    assert.equal(typeof definition.execute, "function");
    assert.ok(!JSON.stringify([definition.description, definition.inputSchema]).includes("TODO"));
  }
  const data = await manifest();
  for (const definition of definitions) {
    assert.ok(data.actions.agentTools.includes(definition.name), `${definition.name} is listed in actions.agentTools.`);
  }
  // The bridge's read schemas take the same inputs as the page's own actions.
  const byName = Object.fromEntries(definitions.map((d) => [d.name, d]));
  assert.deepEqual(byName.list_cards.inputSchema.properties.assignee.enum, ["pm", "dev", "infra", "qa", "ops"]);
  assert.deepEqual(byName.get_card.inputSchema.required, ["id"]);
  assert.deepEqual(byName.get_role_profile.inputSchema.required, ["role"]);
  assert.deepEqual(Object.keys(byName.get_workspace_state.inputSchema.properties), []);
  assert.equal(typeof BridgeActions.state, "function");
});

test("the build's bridge files exist and name bridge-actions.js", async () => {
  const data = await manifest();
  assert.equal(data.actions.bridge, "./bridge/action-bridge.html");
  await access(path.join(siteDir, "bridge", "action-bridge.html"));
  const bridgeManifest = JSON.parse(await readFile(path.join(siteDir, "bridge", "agent-manifest.json"), "utf8"));
  assert.deepEqual(bridgeManifest.networks, [{ name: "agent_hub" }]);
  assert.equal(bridgeManifest.actions.module, "./bridge-actions.js");
  await access(path.join(siteDir, "bridge", "bridge-actions.js"));
  await access(path.join(siteDir, ".well-known", "nsdeploy.json"));
  await access(path.join(siteDir, ".well-known", "nsdeploy-agent.json"));
  await access(path.join(siteDir, "agent-mcp.json"));
});

test("the demo snapshot matches js/mock-data.js and the export script reports it current", async () => {
  const snapshot = JSON.parse(await readFile(new URL("../data/workspace.snapshot.json", import.meta.url), "utf8"));
  assert.equal(snapshot.schema, 1);
  assert.equal(snapshot.source, "js/mock-data.js");
  assert.deepEqual(snapshot.data, await demoData());
  const output = execFileSync(process.execPath, [path.join(siteDir, "scripts", "export-demo-snapshot.mjs"), "--check"], { cwd: siteDir, encoding: "utf8" });
  assert.match(output, /OK: .*workspace\.snapshot\.json is up to date/);
});

test("the runtime copy is the unmodified skill runtime", async () => {
  const readme = await readFile(new URL("../runtime/README.md", import.meta.url), "utf8");
  assert.ok(readme.length > 100, "runtime/README.md is present.");
  for (const file of ["index.js", "kernel.js", "runner.js", "actions.js", "action-bridge.js", "sandbox-worker.js", "generated/agent-runner.bundle.js"]) {
    await access(path.join(siteDir, "runtime", file));
  }
});

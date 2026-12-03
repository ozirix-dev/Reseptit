"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function writeRuntimeReport(report, prefix) {
  const { RECIPAVO_QA_RUN_ID: runId, RECIPAVO_QA_CHILD_REPORT: target } = process.env;
  if (runId || target) {
    assert.match(runId ?? "", /^[a-f0-9]{32}$/);
    assert.ok(target && path.isAbsolute(target), "Absolute QA report path required");
    assert.equal(path.basename(target), prefix + "-" + runId + ".json", "QA report path does not match run");
    fs.writeFileSync(target, JSON.stringify({ ...report, runId }, null, 2) + "\n", { flag: "wx", mode: 0o600 });
    return target;
  }

  const directory = path.resolve("qa-results");
  fs.mkdirSync(directory, { recursive: true });
  const file = path.join(directory, prefix + "-" + report.finishedAt.replace(/[:.]/g, "-") + ".json");
  fs.writeFileSync(file, JSON.stringify(report, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  return file;
}

// Managed runs retain a private ledger if hard termination prevents finally.
const recoveryKinds = {
  "auth-request": /^qa-[a-z0-9-]+@example\.test$/,
  "auth-user": /^[a-f0-9-]{36}$/,
  "recipe": /^[a-f0-9-]{36}$/,
  "proposal": /^[a-f0-9-]{36}$/,
  "editor-role": /^[a-f0-9-]{36}$/,
  "wrangler": /^[1-9][0-9]{0,9}:4174$/,
  "vars-request": /^site\/\.dev\.vars$/,
  "vars-file": /^site\/\.dev\.vars:[0-9]+:[0-9]+$/,
};
let journal;

function recordRuntimeRecovery(kind, identity) {
  const { RECIPAVO_QA_RUN_ID: runId, RECIPAVO_QA_CHILD_REPORT: target } = process.env;
  if (!runId && !target) return;
  assert.match(runId ?? "", /^[a-f0-9]{32}$/);
  assert.ok(path.isAbsolute(target ?? "") &&
    path.basename(path.dirname(target)) === "recipavo-qa-" + runId &&
    ["pages-runtime", "editorial", "pagination"].some(prefix =>
      path.basename(target) === prefix + "-" + runId + ".json"),
  "Private QA recovery path does not match run");
  assert.ok(Object.hasOwn(recoveryKinds, kind), "Unknown QA recovery resource");
  assert.match(String(identity), recoveryKinds[kind], "Invalid QA recovery identity");
  const file = target + ".recovery.jsonl";
  const flags = journal ? fs.constants.O_WRONLY | fs.constants.O_APPEND : "wx";
  const fd = fs.openSync(file, flags, 0o600);
  try {
    const current = fs.fstatSync(fd);
    if (journal) {
      assert.ok(journal.file === file && current.isFile() &&
        current.dev === journal.dev && current.ino === journal.ino, "Private QA recovery file was replaced");
    } else {
      journal = { file, dev: current.dev, ino: current.ino };
    }
    fs.writeFileSync(fd, JSON.stringify({ at: new Date().toISOString(), runId, kind, identity }) + "\n");
  } finally { fs.closeSync(fd); }
}

async function createRecordedRuntimeProposal(create) {
  const proposal = await create();
  recordRuntimeRecovery("proposal", proposal.id);
  return proposal;
}

module.exports = { createRecordedRuntimeProposal, recordRuntimeRecovery, writeRuntimeReport };
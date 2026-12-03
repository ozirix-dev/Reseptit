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

module.exports = { writeRuntimeReport };
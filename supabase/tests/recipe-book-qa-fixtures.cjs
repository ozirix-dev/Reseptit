"use strict";

const assert = require("node:assert/strict");
const { recordRuntimeRecovery } = require("./recipe-book-runtime-report.cjs");
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function createFixtureAdmin() {
  const api = "http://127.0.0.1:58521/auth/v1/admin/users";
  const service = process.env.BOOK_TEST_SERVICE;
  const jwt = process.env.BOOK_TEST_SERVICE_ROLE_JWT;
  assert.ok(service?.startsWith("sb_secret_") && jwt?.split(".").length === 3, "Local Admin keys required");
  const claims = JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString("utf8"));
  assert.equal(claims.role, "service_role", "Local Admin role required");
  const fixtures = new Map();
  let unconfirmed = false;

  async function request(url, method, body) {
    return fetch(url, {
      method, redirect: "error", signal: AbortSignal.timeout(8000),
      headers: { apikey: service, Authorization: "Bearer " + jwt, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  return {
    async create(email) {
      assert.match(email, /^[a-z0-9-]+@example\.test$/);
      assert.ok(!fixtures.has(email), "Duplicate fixture email in this run");
      recordRuntimeRecovery("auth-request", email);
      let response, user;
      try {
        response = await request(api, "POST", { email, email_confirm: true });
        if (!response.ok) {
          if (response.status >= 500) unconfirmed = true;
          throw Error("Fixture creation was denied");
        }
        user = await response.json();
        if (!uuid.test(user.id) || user.email !== email) {
          unconfirmed = true;
          throw Error("Fixture identity unconfirmed");
        }
      } catch {
        if (!response || response.ok) unconfirmed = true;
        throw Error("Synthetic Auth fixture could not be verified");
      }
      fixtures.set(email, user.id);
      recordRuntimeRecovery("auth-user", user.id);
      return user.id;
    },

    async cleanup() {
      if (!fixtures.size && !unconfirmed) return "NOT_CREATED";
      let failed = unconfirmed;
      for (const [email, id] of fixtures) {
        try {
          const url = api + "/" + id;
          const before = await request(url, "GET");
          if (before.status === 404) continue;
          assert.ok(before.ok && (await before.json()).email === email, "Owned fixture identity changed");
          assert.ok((await request(url, "DELETE")).ok, "Synthetic Auth deletion failed");
          assert.equal((await request(url, "GET")).status, 404, "Synthetic Auth deletion unconfirmed");
        } catch { failed = true; }
      }
      return failed ? "FAIL" : "PASS";
    },
  };
}

module.exports = { createFixtureAdmin };
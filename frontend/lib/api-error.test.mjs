import test from "node:test";
import assert from "node:assert/strict";
import { getApiErrorMessage, shouldExpireSession } from "./api-error.mjs";

test("getApiErrorMessage formats string, array, domain errors, and timeouts", () => {
  assert.equal(getApiErrorMessage({ response: { data: { message: "Bad input" } } }), "Bad input");
  assert.equal(
    getApiErrorMessage({ response: { data: { message: ["err1", "err2"] } } }),
    "err1 err2",
  );
  assert.equal(
    getApiErrorMessage({
      response: { data: { message: "Rejected.", errors: ["item 1 missing explanation"] } },
    }),
    "Rejected. item 1 missing explanation",
  );
  assert.match(getApiErrorMessage({ code: "ECONNABORTED" }), /timed out/i);
  assert.equal(getApiErrorMessage(new Error("boom"), "Fallback"), "Fallback");
});

test("shouldExpireSession triggers only on non-auth 401 responses", () => {
  assert.equal(shouldExpireSession(401, "/users/me"), true);
  assert.equal(shouldExpireSession(401, "/practice/generate"), true);
  assert.equal(shouldExpireSession(401, "/auth/login"), false);
  assert.equal(shouldExpireSession(401, "/api/auth/register"), false);
  assert.equal(shouldExpireSession(403, "/practice/generate"), false);
  assert.equal(shouldExpireSession(500, "/users/me"), false);
});

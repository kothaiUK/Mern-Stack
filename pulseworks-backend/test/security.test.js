process.env.JWT_SECRET = "unit-test-secret-with-at-least-thirty-two-bytes";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  hashPassword,
  isStrongPassword,
  verifyPassword,
} = require("../security/passwords");
const { generateToken, verifyToken } = require("../security/tokens");
const requireAdmin = require("../middleware/requireAdmin");
const { consumeAiRateLimit } = require("../controllers/aiController");

test("passwords are hashed and only the original password verifies", async () => {
  const password = "Strong test password 123!";
  const passwordHash = await hashPassword(password);

  assert.notEqual(passwordHash, password);
  assert.equal(await verifyPassword(password, passwordHash), true);
  assert.equal(await verifyPassword("wrong password", passwordHash), false);
});

test("strong passwords require eight characters, mixed case, and a number", () => {
  assert.equal(isStrongPassword("Strong12"), true);
  assert.equal(isStrongPassword("strong123"), false);
  assert.equal(isStrongPassword("STRONG123"), false);
  assert.equal(isStrongPassword("Strongabc"), false);
  assert.equal(isStrongPassword("Str123"), false);
  assert.equal(isStrongPassword(`A1${"b".repeat(71)}`), false);
});

test("session tokens are signed and tampering is rejected", () => {
  const token = generateToken("65f123456789012345678901", 2, "session-test-id");

  assert.equal(verifyToken(token).sub, "65f123456789012345678901");
  assert.equal(verifyToken(token).ver, 2);
  assert.equal(verifyToken(token).jti, "session-test-id");
  assert.throws(() => verifyToken(`${token}tampered`));
});

test("only administrators pass the administrator guard", () => {
  let nextCalled = false;
  const adminResponse = {
    status() {
      return this;
    },
    json() {
      assert.fail("An administrator should not be rejected");
    },
  };
  requireAdmin({ user: { role: "admin" } }, adminResponse, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);

  let statusCode;
  let responseBody;
  const userResponse = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    },
  };
  requireAdmin({ user: { role: "user" } }, userResponse, () => {
    assert.fail("A regular user must not pass the administrator guard");
  });
  assert.equal(statusCode, 403);
  assert.equal(responseBody.message, "Administrator access required");
});

test("AI requests are rate limited per signed-in user", () => {
  const userId = "rate-limit-test-user";
  for (let request = 0; request < 10; request += 1) {
    assert.equal(consumeAiRateLimit(userId), true);
  }
  assert.equal(consumeAiRateLimit(userId), false);
});

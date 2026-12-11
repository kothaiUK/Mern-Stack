process.env.JWT_SECRET = "unit-test-secret-with-at-least-thirty-two-bytes";

const assert = require("node:assert/strict");
const test = require("node:test");
const User = require("../models/User");
const { verifyPassword } = require("../security/passwords");
const { resetUserPassword } = require("../controllers/userController");

const userId = "65f123456789012345678901";

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test("admin password reset hashes the new password and revokes existing sessions", async () => {
  const originalFindById = User.findById;
  const user = {
    role: "user",
    passwordHash: "old-hash",
    tokenVersion: 4,
    async save() {},
  };
  User.findById = async () => user;
  const response = createResponse();

  try {
    await resetUserPassword(
      { params: { id: userId }, body: { password: "ResetPass123" } },
      response
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.message, "Password reset successfully");
    assert.notEqual(user.passwordHash, "old-hash");
    assert.equal(await verifyPassword("ResetPass123", user.passwordHash), true);
    assert.equal(user.tokenVersion, 5);
  } finally {
    User.findById = originalFindById;
  }
});

test("password reset rejects weak passwords before loading a user", async () => {
  const originalFindById = User.findById;
  User.findById = async () => {
    assert.fail("Invalid passwords should not trigger a database lookup");
  };
  const response = createResponse();

  try {
    await resetUserPassword(
      { params: { id: userId }, body: { password: "weakpass" } },
      response
    );

    assert.equal(response.statusCode, 400);
    assert.match(response.body.message, /at least 8 characters/);
  } finally {
    User.findById = originalFindById;
  }
});

test("password reset cannot change administrator passwords", async () => {
  const originalFindById = User.findById;
  const user = { role: "admin", tokenVersion: 0, async save() {} };
  User.findById = async () => user;
  const response = createResponse();

  try {
    await resetUserPassword(
      { params: { id: userId }, body: { password: "ResetPass123" } },
      response
    );

    assert.equal(response.statusCode, 403);
    assert.equal(user.tokenVersion, 0);
  } finally {
    User.findById = originalFindById;
  }
});

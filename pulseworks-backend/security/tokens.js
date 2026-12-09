const jwt = require("jsonwebtoken");
const { randomUUID } = require("node:crypto");
const {
  getJwtSecret,
  TOKEN_TTL_SECONDS,
} = require("../config/authConfig");

const TOKEN_ISSUER = "pulseworks-api";
const TOKEN_AUDIENCE = "pulseworks-app";

const generateSessionId = () => randomUUID();

const generateToken = (
  userId,
  tokenVersion = 0,
  sessionId = generateSessionId()
) =>
  jwt.sign(
    { sub: String(userId), ver: tokenVersion, jti: sessionId },
    getJwtSecret(),
    {
      algorithm: "HS256",
      audience: TOKEN_AUDIENCE,
      expiresIn: TOKEN_TTL_SECONDS,
      issuer: TOKEN_ISSUER,
    }
  );

const verifyToken = (token) =>
  jwt.verify(token, getJwtSecret(), {
    algorithms: ["HS256"],
    audience: TOKEN_AUDIENCE,
    issuer: TOKEN_ISSUER,
  });

module.exports = { generateSessionId, generateToken, verifyToken };

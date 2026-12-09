const mongoose = require("mongoose");
const Session = require("../models/Session");
const User = require("../models/User");
const { verifyToken } = require("../security/tokens");

const rejectRequest = (res) =>
  res.status(401).json({ message: "Authentication required" });

const authenticateTokenValue = async (token) => {
  if (typeof token !== "string" || !token) {
    return null;
  }
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return null;
  }

  if (
    typeof payload.sub !== "string" ||
    !mongoose.isValidObjectId(payload.sub) ||
    !Number.isSafeInteger(payload.ver) ||
    payload.ver < 0 ||
    typeof payload.jti !== "string"
  ) {
    return null;
  }

  const [user, session] = await Promise.all([
    User.findById(payload.sub).select("name email role isActive tokenVersion"),
    Session.findOne({
      sessionId: payload.jti,
      userId: payload.sub,
      expiresAt: { $gt: new Date() },
    }).select("_id"),
  ]);
  if (
    !user ||
    !user.isActive ||
    user.tokenVersion !== payload.ver ||
    !session
  ) {
    return null;
  }

  return {
    sessionId: payload.jti,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

const authenticateToken = async (req, res, next) => {
  const authorization = req.get("Authorization");
  const bearerMatch = authorization?.match(/^Bearer ([^\s]+)$/i);
  const token = bearerMatch?.[1];
  if (!token) {
    return rejectRequest(res);
  }

  try {
    const authentication = await authenticateTokenValue(token);
    if (!authentication) {
      return rejectRequest(res);
    }

    req.authSessionId = authentication.sessionId;
    req.user = authentication.user;
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = authenticateToken;
module.exports.authenticateTokenValue = authenticateTokenValue;

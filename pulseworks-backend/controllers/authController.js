const User = require("../models/User");
const Session = require("../models/Session");
const { TOKEN_TTL_SECONDS } = require("../config/authConfig");
const { verifyPassword } = require("../security/passwords");
const { generateSessionId, generateToken } = require("../security/tokens");

const login = async (req, res) => {
  const { email, password } = req.body || {};
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({ message: "Enter a valid email and password" });
  }

  try {
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
      isActive: true,
    }).select("+passwordHash");
    const passwordMatches =
      user && (await verifyPassword(password, user.passwordHash));

    if (!passwordMatches) {
      return res.status(401).json({ message: "Email or password is incorrect" });
    }

    const sessionId = generateSessionId();
    const token = generateToken(user.id, user.tokenVersion, sessionId);
    await Session.create({
      sessionId,
      userId: user._id,
      expiresAt: new Date(Date.now() + TOKEN_TTL_SECONDS * 1000),
    });

    return res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    console.error("[Auth] Login failed:", error);
    return res.status(500).json({ message: "Unable to sign in" });
  }
};

const getCurrentUser = (req, res) => res.status(200).json({ user: req.user });

const logout = async (req, res, next) => {
  try {
    const result = await Session.deleteOne({
      sessionId: req.authSessionId,
      userId: req.user.id,
    });
    if (result.deletedCount !== 1) {
      return res.status(401).json({ message: "Authentication required" });
    }

    return res.status(200).json({ message: "Signed out successfully" });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getCurrentUser,
  login,
  logout,
};

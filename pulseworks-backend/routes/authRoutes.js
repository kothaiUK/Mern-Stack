const express = require("express");
const rateLimit = require("express-rate-limit");
const authenticateToken = require("../middleware/authenticateToken");
const { getCurrentUser, login, logout } = require("../controllers/authController");

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many sign-in attempts. Try again later." },
});

const loginHandlers =
  process.env.NODE_ENV === "production" ? [loginLimiter, login] : [login];

router.post("/login", ...loginHandlers);
router.post("/logout", authenticateToken, logout);
router.get("/me", authenticateToken, getCurrentUser);

module.exports = router;

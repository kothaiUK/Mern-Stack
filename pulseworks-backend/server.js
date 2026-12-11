
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const helmet = require("helmet");
const path = require("path");
const { createServer } = require("node:http");
const multer = require("multer");
const mongoose = require("mongoose");
const connectDB = require("./config/dbConfig");
const authenticateToken = require("./middleware/authenticateToken");
const requireAdmin = require("./middleware/requireAdmin");

dotenv.config({ path: path.resolve(__dirname, ".env") });

const { getJwtSecret } = require("./config/authConfig");
getJwtSecret();

const employeeRoutes = require("./routes/employeeRoutes");
const taskRoutes = require("./routes/taskRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const aiRoutes = require("./routes/aiRoutes");
const { attachRealtimeSockets } = require("./realtime/socketServer");

const app = express();
const httpServer = createServer(app);
const configuredOrigins = (process.env.FRONTEND_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const developmentOrigins =
  process.env.NODE_ENV === "production"
    ? []
    : ["http://localhost:5174", "http://localhost:5175"];
const allowedOrigins = [...new Set([...configuredOrigins, ...developmentOrigins])];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, origin || false);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.set("io", attachRealtimeSockets(httpServer, allowedOrigins));
app.use(helmet());
app.use(express.json());

const writeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);
app.use("/api", (req, res, next) => {
  const origin = req.get("Origin");
  if (writeMethods.has(req.method) && origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({ message: "Request origin is not allowed" });
  }
  return next();
});

app.use("/api/auth", authRoutes);
app.use("/api/ai", authenticateToken, aiRoutes);
app.use("/api/users", authenticateToken, requireAdmin, userRoutes);
app.use("/api/employees", authenticateToken, requireAdmin, employeeRoutes);
app.use("/api/tasks", authenticateToken, taskRoutes);
app.use("/api/dashboard", authenticateToken, requireAdmin, dashboardRoutes);
app.use("/api/upload", authenticateToken, requireAdmin, uploadRoutes);
app.use(
  "/uploads",
  authenticateToken,
  requireAdmin,
  (req, res, next) => {
    res.setHeader("Cross-Origin-Resource-Policy", "same-site");
    next();
  },
  express.static(path.resolve(__dirname, "uploads"))
);

app.get("/", (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  const status = [
    "PulseWorks-AI backend: RUNNING",
    `MongoDB: ${isConnected ? "CONNECTED" : "NOT CONNECTED"}`,
    `Database: ${isConnected ? mongoose.connection.name : "unavailable"}`,
  ];

  res.type("text/plain").send(status.join("\n"));
});

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    const message = status === 413 ? "File size must not exceed 2 MB" : error.message;
    return res.status(status).json({ message });
  }

  if (error.status === 400) {
    return res.status(400).json({ message: error.message });
  }

  console.error("[Server] Request failed:", error);
  res.status(500).json({ message: "Internal server error" });
});

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  await connectDB();

  httpServer.listen(PORT, () => {
    console.log(`[Server] Listening at http://localhost:${PORT}`);
  });
};

startServer();

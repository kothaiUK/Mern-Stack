
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const helmet = require("helmet");
const path = require("path");
const multer = require("multer");
const mongoose = require("mongoose");
const connectDB = require("./config/dbConfig");
const employeeRoutes = require("./routes/employeeRoutes");
const taskRoutes = require("./routes/taskRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const uploadRoutes = require("./routes/uploadRoutes");

dotenv.config({ path: require("path").resolve(__dirname, ".env") });

const app = express();

app.use(cors());
app.use(helmet());
app.use(express.json());
app.use("/uploads", express.static(path.resolve(__dirname, "uploads")));
app.use("/api/employees", employeeRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/upload", uploadRoutes);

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

  app.listen(PORT, () => {
    console.log(`[Server] Listening at http://localhost:${PORT}`);
  });
};

startServer();

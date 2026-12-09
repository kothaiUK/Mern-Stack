const { Server } = require("socket.io");
const {
  AiServiceError,
  consumeAiRateLimit,
  generateAiReply,
} = require("../controllers/aiController");
const { authenticateTokenValue } = require("../middleware/authenticateToken");

const attachRealtimeSockets = (httpServer, allowedOrigins) => {
  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
      credentials: true,
    },
    transports: ["websocket"],
    allowRequest: (request, callback) => {
      const origin = request.headers.origin;
      callback(null, !origin || allowedOrigins.includes(origin));
    },
  });

  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    try {
      const authentication = await authenticateTokenValue(token);
      if (!authentication) {
        return next(new Error("Authentication required"));
      }

      socket.data.authToken = token;
      socket.data.user = authentication.user;
      return next();
    } catch (error) {
      console.error("[AI Socket] Authentication failed:", error);
      return next(new Error("Unable to authenticate socket"));
    }
  });

  io.on("connection", (socket) => {
    if (socket.data.user.role === "admin") {
      socket.join("admins");
    } else {
      socket.join(`users:${socket.data.user.id}`);
    }

    let isProcessing = false;

    socket.on("ai:message", async (payload) => {
      const requestId =
        typeof payload?.requestId === "string" &&
        payload.requestId.length <= 100
          ? payload.requestId
          : "";

      const sendError = (message) =>
        socket.emit("ai:error", { requestId, message });

      if (!requestId) {
        return sendError("Invalid AI chat request.");
      }
      if (isProcessing) {
        return sendError("Wait for the current AI response before sending another message.");
      }

      isProcessing = true;
      try {
        const authentication = await authenticateTokenValue(
          socket.data.authToken
        );
        if (!authentication) {
          sendError("Your session has expired. Sign in again.");
          socket.disconnect(true);
          return;
        }

        if (!consumeAiRateLimit(authentication.user.id)) {
          sendError("Too many AI requests. Please try again in a minute.");
          return;
        }

        socket.emit("ai:started", { requestId });
        const reply = await generateAiReply(
          payload.message,
          payload.history
        );
        socket.emit("ai:reply", { requestId, reply });
      } catch (error) {
        sendError(
          error instanceof AiServiceError
            ? error.message
            : "Unable to reach the AI service."
        );
      } finally {
        isProcessing = false;
      }
    });
  });

  return io;
};

const notifyAdmins = async (io, event, payload) => {
  try {
    const adminSockets = await io.in("admins").fetchSockets();
    await Promise.all(
      adminSockets.map(async (socket) => {
        const authentication = await authenticateTokenValue(
          socket.data.authToken
        );
        if (!authentication || authentication.user.role !== "admin") {
          socket.disconnect(true);
          return;
        }

        socket.emit(event, payload);
      })
    );
  } catch (error) {
    console.error("[Realtime] Unable to deliver admin notification:", error);
  }
};

const notifyUser = async (io, userId, event, payload) => {
  try {
    const userSockets = await io.in(`users:${userId}`).fetchSockets();
    await Promise.all(
      userSockets.map(async (socket) => {
        const authentication = await authenticateTokenValue(
          socket.data.authToken
        );
        if (
          !authentication ||
          authentication.user.role !== "user" ||
          authentication.user.id !== String(userId)
        ) {
          socket.disconnect(true);
          return;
        }

        socket.emit(event, payload);
      })
    );
  } catch (error) {
    console.error("[Realtime] Unable to deliver user notification:", error);
  }
};

module.exports = { attachRealtimeSockets, notifyAdmins, notifyUser };

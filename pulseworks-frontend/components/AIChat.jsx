import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import api, { getSessionToken } from "../config/api";
import "./AIChat.css";

function AIChat() {
  const [messages, setMessages] = useState([
    {
      role: "model",
      text: "Hello! I am PulseWorks AI. Ask me about tasks, planning, or productivity.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("connecting");
  const [error, setError] = useState("");
  const socketRef = useRef(null);
  const activeRequestId = useRef(null);

  useEffect(() => {
    const token = getSessionToken();
    const socket = io(new URL(api.defaults.baseURL).origin, {
      auth: { token: token || "" },
      transports: ["websocket"],
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnectionStatus("connected");
      setError("");
    });

    socket.on("connect_error", (connectionError) => {
      setConnectionStatus("error");
      setError(connectionError.message || "Unable to connect to PulseWorks AI.");
    });

    socket.on("disconnect", () => {
      setConnectionStatus("disconnected");
      if (activeRequestId.current) {
        activeRequestId.current = null;
        setIsSending(false);
        setError("Connection lost. Please send your message again.");
      }
    });

    socket.on("ai:reply", ({ requestId, reply }) => {
      if (requestId !== activeRequestId.current) {
        return;
      }

      activeRequestId.current = null;
      setMessages((current) => [...current, { role: "model", text: reply }]);
      setIsSending(false);
    });

    socket.on("ai:error", ({ requestId, message }) => {
      if (requestId !== activeRequestId.current) {
        return;
      }

      activeRequestId.current = null;
      setError(message || "Unable to contact PulseWorks AI.");
      setIsSending(false);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const sendMessage = (event) => {
    event.preventDefault();
    const message = input.trim();
    const socket = socketRef.current;
    if (!message || isSending) {
      return;
    }
    if (!socket?.connected) {
      setError("AI chat is not connected. Please wait and try again.");
      return;
    }

    const requestId =
      globalThis.crypto?.randomUUID?.() ||
      `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    setError("");
    setIsSending(true);
    activeRequestId.current = requestId;
    setInput("");
    setMessages((current) => [...current, { role: "user", text: message }]);

    socket.emit("ai:message", {
      requestId,
      message,
      history: messages,
    });
  };

  return (
    <section className="ai-chat">
      <div className="ai-chat-heading">
        <div>
          <h1>PulseWorks AI Assistant</h1>
          <p>Chat in real time over a secure WebSocket connection.</p>
        </div>
        <span
          className={`ai-chat-connection ${connectionStatus}`}
          role="status"
        >
          {connectionStatus === "connected"
            ? "Connected"
            : connectionStatus === "connecting"
              ? "Connecting..."
              : connectionStatus === "disconnected"
                ? "Reconnecting..."
                : "Connection error"}
        </span>
      </div>

      {error && (
        <p className="ai-chat-error" role="alert">
          {error}
        </p>
      )}

      <div className="ai-chat-panel">
        <div className="ai-chat-messages" aria-live="polite">
          {messages.map((message, index) => (
            <div
              className={`ai-message ${message.role === "user" ? "user" : "assistant"}`}
              key={`${message.role}-${index}`}
            >
              <span>{message.role === "user" ? "You" : "AI"}</span>
              <p>{message.text}</p>
            </div>
          ))}
          {isSending && (
            <div className="ai-message assistant">
              <span>AI</span>
              <p>Thinking...</p>
            </div>
          )}
        </div>

        <form className="ai-chat-form" onSubmit={sendMessage}>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask PulseWorks AI..."
            maxLength={4000}
            aria-label="Message PulseWorks AI"
          />
          <button
            type="submit"
            disabled={isSending || connectionStatus !== "connected" || !input.trim()}
          >
            {isSending ? "Sending..." : "Send"}
          </button>
        </form>
      </div>
    </section>
  );
}

export default AIChat;

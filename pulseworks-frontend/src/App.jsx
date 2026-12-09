
import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import "./App.css";
import Tasks from "../components/Tasks";
import Employee from "../components/Employee";
import FileUpload from "../components/FileUpload";
import Login from "../components/Login";
import Users from "../components/Users";
import AIChat from "../components/AIChat";
import api, { clearSessionToken, getSessionToken } from "../config/api";

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [dashboardStats, setDashboardStats] = useState(null);
  const [statsError, setStatsError] = useState("");
  const [authUser, setAuthUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [authError, setAuthError] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [taskRefreshKey, setTaskRefreshKey] = useState(0);
  const [realtimeStatus, setRealtimeStatus] = useState("connecting");

  useEffect(() => {
    const interceptorId = api.interceptors.response.use(
      (response) => response,
      (error) => {
        const requestUrl = error.config?.url || "";
        if (error.response?.status === 401 && !requestUrl.startsWith("/auth/")) {
          clearSessionToken();
          setAuthUser(null);
          setDashboardStats(null);
          setNotifications([]);
          setUnreadNotifications(0);
        }
        return Promise.reject(error);
      }
    );

    return () => api.interceptors.response.eject(interceptorId);
  }, []);

  useEffect(() => {
    if (!authUser) {
      return undefined;
    }

    const token = getSessionToken();
    const socket = io(new URL(api.defaults.baseURL).origin, {
      auth: { token: token || "" },
      transports: ["websocket"],
    });

    socket.on("connect", () => setRealtimeStatus("connected"));
    socket.on("connect_error", () => setRealtimeStatus("error"));
    socket.on("disconnect", () => setRealtimeStatus("disconnected"));

    const addNotification = (notification, message) => {
      const item = {
        id: notification.notificationId,
        message,
        createdAt: notification.changedAt,
      };
      setNotifications((current) => [item, ...current].slice(0, 20));
      setUnreadNotifications((count) => count + 1);
      setTaskRefreshKey((key) => key + 1);
    };

    if (authUser.role === "admin") {
      socket.on("task:status-changed", (notification) => {
        addNotification(
          notification,
          `${notification.changedBy} changed "${notification.taskTitle}" to ${notification.status}.`
        );
      });
    } else {
      socket.on("task:changed", (notification) => {
        const messages = {
          assigned: `A new task was assigned to you: "${notification.taskTitle}".`,
          updated: `Your task "${notification.taskTitle}" was updated.`,
          unassigned: `Task "${notification.taskTitle}" is no longer assigned to you.`,
          deleted: `Task "${notification.taskTitle}" was deleted.`,
        };
        addNotification(
          notification,
          messages[notification.action] || "Your task list has changed."
        );
      });
    }

    return () => socket.disconnect();
  }, [authUser]);

  useEffect(() => {
    let isActive = true;
    api
      .get("/auth/me")
      .then((response) => {
        if (isActive) {
          const user = response.data.user;
          setAuthUser(user);
          setActivePage(user.role === "admin" ? "Dashboard" : "Tasks");
        }
      })
      .catch((error) => {
        if (!isActive) {
          return;
        }
        if (error.response?.status === 401) {
          clearSessionToken();
        } else {
          console.error("Authentication check error:", error);
          setAuthError("Unable to verify your session. Check the backend connection.");
        }
      })
      .finally(() => {
        if (isActive) {
          setIsCheckingAuth(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (!authUser || authUser.role !== "admin" || activePage !== "Dashboard") {
      return undefined;
    }

    let isActive = true;

    api
      .get("/dashboard/stats")
      .then((response) => {
        if (isActive) {
          setDashboardStats(response.data);
          setStatsError("");
        }
      })
      .catch((error) => {
        console.error("Dashboard stats error:", error);
        if (isActive) {
          setStatsError(
            error.response?.data?.message || "Unable to load dashboard stats."
          );
        }
      });

    return () => {
      isActive = false;
    };
  }, [activePage, authUser, taskRefreshKey]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    setAuthError("");
    try {
      await api.post("/auth/logout");
      clearSessionToken();
      setAuthUser(null);
      setDashboardStats(null);
      setNotifications([]);
      setUnreadNotifications(0);
      setShowNotifications(false);
    } catch (error) {
      console.error("Logout error:", error);
      if (error.response?.status === 401) {
        clearSessionToken();
        setAuthUser(null);
        setDashboardStats(null);
        setNotifications([]);
        setUnreadNotifications(0);
        setShowNotifications(false);
        return;
      }
      setAuthError(error.response?.data?.message || "Unable to sign out. Try again.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleLogin = (user) => {
    setAuthError("");
    setNotifications([]);
    setUnreadNotifications(0);
    setShowNotifications(false);
    setRealtimeStatus("connecting");
    setAuthUser(user);
    setActivePage(user.role === "admin" ? "Dashboard" : "Tasks");
  };

  if (isCheckingAuth) {
    return (
      <main className="login-page">
        <p role="status">Checking your session...</p>
      </main>
    );
  }

  if (!authUser) {
    return <Login onLogin={handleLogin} sessionError={authError} />;
  }

  const totalTasks = dashboardStats?.totalTasks || 0;
  const completedTasks = dashboardStats?.completedTasks || 0;
  const completionRate = totalTasks
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

  const menuItems =
    authUser.role === "admin"
      ? [
          { name: "Dashboard", icon: "▦" },
          { name: "Employees", icon: "♙" },
          { name: "Tasks", icon: "✓" },
          { name: "File Upload", icon: "⇧" },
          { name: "Users", icon: "♧" },
          { name: "AI Assistant", icon: "✦" },
        ]
      : [
          { name: "Tasks", icon: "✓" },
          { name: "AI Assistant", icon: "✦" },
        ];

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <span>
            PulseWorks<span className="brand-ai"> AI</span>
          </span>
        </div>

        <p className="menu-label">MAIN MENU</p>

        <nav>
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${activePage === item.name ? "active" : ""}`}
              onClick={() => setActivePage(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-avatar">
            {(authUser.name || authUser.email)[0].toUpperCase()}
          </div>
          <div className="profile-details">
            <strong>{authUser.name || authUser.email}</strong>
            <small>{authUser.role === "admin" ? "Administrator" : "User"}</small>
          </div>
          <button
            className="logout-button"
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? "..." : "Sign out"}
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="topbar-subtitle">WORKSPACE / {activePage.toUpperCase()}</p>
            <h2>{activePage}</h2>
          </div>
          <div className="topbar-right">
            <div className="notification-wrapper">
              <button
                type="button"
                className="notification-button"
                aria-label={`Notifications, ${unreadNotifications} unread`}
                aria-expanded={showNotifications}
                onClick={() => {
                  setShowNotifications((isOpen) => !isOpen);
                  setUnreadNotifications(0);
                }}
              >
                <span aria-hidden="true">🔔</span>
                Notifications
                {unreadNotifications > 0 && (
                  <span className="notification-count">
                    {unreadNotifications > 99 ? "99+" : unreadNotifications}
                  </span>
                )}
              </button>
              {showNotifications && (
                <div
                  className="notification-panel"
                  role="region"
                  aria-label="Recent notifications"
                >
                  <strong>Recent activity</strong>
                  {notifications.length === 0 ? (
                    <p className="notification-empty">No activity yet.</p>
                  ) : (
                    notifications.map((notification) => (
                      <article
                        key={notification.id}
                        className="notification-item"
                      >
                        <p>{notification.message}</p>
                        <time dateTime={notification.createdAt}>
                          {new Date(notification.createdAt).toLocaleTimeString()}
                        </time>
                      </article>
                    ))
                  )}
                </div>
              )}
            </div>
            <span
              className={`status-dot ${realtimeStatus !== "connected" ? "offline" : ""}`}
            ></span>
            {realtimeStatus === "connected" ? "Live updates" : "Live updates offline"}
          </div>
        </header>

        <section className="page-content">
          {authError && (
            <p className="dashboard-error" role="alert">
              {authError}
            </p>
          )}

          {activePage === "Dashboard" && (
            <>
              <div className="welcome-section">
                <div>
                  <h1>Welcome to PulseWorks AI</h1>
                  <p>Manage your team and work efficiently from one place.</p>
                </div>
                <span className="welcome-icon">✦</span>
              </div>

              {statsError && (
                <p className="dashboard-error" role="alert">
                  {statsError}
                </p>
              )}

              <div className="stats-grid">
                <div className="stat-card">
                  <span className="stat-icon purple">♙</span>
                  <p>Total Employees</p>
                  <h2>{dashboardStats ? dashboardStats.employeeCount : "—"}</h2>
                  <small>People in your workspace</small>
                </div>

                <div className="stat-card">
                  <span className="stat-icon blue">✓</span>
                  <p>Active Tasks</p>
                  <h2>{dashboardStats ? dashboardStats.activeTasks : "—"}</h2>
                  <small>Pending or in progress</small>
                </div>

                <div className="stat-card">
                  <span className="stat-icon orange">⇧</span>
                  <p>Files Stored</p>
                  <h2>{dashboardStats ? dashboardStats.uploadCount : "—"}</h2>
                  <small>Documents in your workspace</small>
                </div>
              </div>

              <div className="section-card">
                <div className="dashboard-section-heading">
                  <div>
                    <h3>Workspace overview</h3>
                    <p>Choose a module or check your team’s progress.</p>
                  </div>
                  <div className="completion-summary">
                    <span>Tasks completed</span>
                    <strong>
                      {dashboardStats
                        ? `${completedTasks} / ${totalTasks}`
                        : "—"}
                    </strong>
                  </div>
                </div>
                <div
                  className="completion-track"
                  role="progressbar"
                  aria-label="Task completion"
                  aria-valuemin="0"
                  aria-valuemax="100"
                  aria-valuenow={completionRate}
                >
                  <span style={{ width: `${completionRate}%` }} />
                </div>
                <div className="quick-actions">
                  <button onClick={() => setActivePage("Employees")}>
                    + Manage Employees
                  </button>
                  <button onClick={() => setActivePage("Tasks")}>
                    ✓ Manage Tasks
                  </button>
                  <button onClick={() => setActivePage("File Upload")}>
                    ⇧ Upload Files
                  </button>
                </div>
              </div>
            </>
          )}

          {authUser.role === "admin" && activePage === "Employees" && <Employee />}

          {authUser.role === "admin" && activePage === "File Upload" && <FileUpload />}

          {activePage === "Tasks" && (
            <Tasks currentUser={authUser} refreshKey={taskRefreshKey} />
          )}

          {authUser.role === "admin" && activePage === "Users" && <Users />}
          {activePage === "AI Assistant" && <AIChat />}
        </section>
      </main>
    </div>
  );
}

export default App;

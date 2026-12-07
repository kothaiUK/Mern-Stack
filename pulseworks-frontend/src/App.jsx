
import { useEffect, useState } from "react";
import "./App.css";
import Tasks from "../components/Tasks";
import Employee from "../components/Employee";
import FileUpload from "../components/FileUpload";
import api from "../config/api";

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [dashboardStats, setDashboardStats] = useState(null);
  const [statsError, setStatsError] = useState("");

  useEffect(() => {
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
  }, [activePage]);

  const totalTasks = dashboardStats?.totalTasks || 0;
  const completedTasks = dashboardStats?.completedTasks || 0;
  const completionRate = totalTasks
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

  const menuItems = [
    { name: "Dashboard", icon: "▦" },
    { name: "Employees", icon: "♙" },
    { name: "Tasks", icon: "✓" },
    { name: "File Upload", icon: "⇧" },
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
          <div className="profile-avatar">K</div>
          <div>
            <strong>Admin</strong>
            <small>Administrator</small>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="topbar-subtitle">WORKSPACE / {activePage.toUpperCase()}</p>
            <h2>{activePage}</h2>
          </div>
          <div className="topbar-right">
            <span className="status-dot"></span>
            System Workspace
          </div>
        </header>

        <section className="page-content">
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

          {activePage === "Employees" && <Employee />}

          {activePage === "File Upload" && <FileUpload />}

          {activePage === "Tasks" && <Tasks />}
        </section>
      </main>
    </div>
  );
}

export default App;

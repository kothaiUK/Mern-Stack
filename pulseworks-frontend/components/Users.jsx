import { useCallback, useEffect, useState } from "react";
import api from "../config/api";
import "./Users.css";

function Users() {
  const [users, setUsers] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resettingUserId, setResettingUserId] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const requestUsers = useCallback(async () => {
    const response = await api.get("/users?includeInactive=true");
    return Array.isArray(response.data) ? response.data : [];
  }, []);

  useEffect(() => {
    let isActive = true;

    requestUsers()
      .then((userList) => {
        if (isActive) {
          setUsers(userList);
          setError("");
        }
      })
      .catch((requestError) => {
        console.error("User list error:", requestError);
        if (isActive) {
          setError(requestError.response?.data?.message || "Unable to load users.");
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [requestUsers]);

  const loadUsers = async () => {
    try {
      setUsers(await requestUsers());
      setError("");
    } catch (requestError) {
      console.error("User list error:", requestError);
      setError(requestError.response?.data?.message || "Unable to load users.");
    }
  };

  const createUser = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    setNotice("");

    try {
      await api.post("/users", { name, email, password });
      setName("");
      setEmail("");
      setPassword("");
      setNotice("User account created.");
      await loadUsers();
    } catch (requestError) {
      console.error("User creation error:", requestError);
      setError(requestError.response?.data?.message || "Unable to create user.");
    } finally {
      setIsSaving(false);
    }
  };

  const changeUserStatus = async (user) => {
    const nextStatus = !user.isActive;
    const action = nextStatus ? "activate" : "deactivate";
    if (!window.confirm(`${action[0].toUpperCase()}${action.slice(1)} ${user.name}?`)) {
      return;
    }

    setError("");
    setNotice("");
    try {
      await api.patch(`/users/${user._id}/active`, { isActive: nextStatus });
      setNotice(`${user.name} account ${nextStatus ? "activated" : "deactivated"}.`);
      await loadUsers();
    } catch (requestError) {
      console.error("User status update error:", requestError);
      setError(requestError.response?.data?.message || "Unable to update user.");
    }
  };

  const resetUserPassword = async (event, user) => {
    event.preventDefault();
    setIsResetting(true);
    setError("");
    setNotice("");

    try {
      await api.patch(`/users/${user._id}/password`, { password: resetPassword });
      setResetPassword("");
      setResettingUserId("");
      setNotice(
        `${user.name}'s password was reset. Their existing sessions have been signed out.`
      );
    } catch (requestError) {
      console.error("Password reset error:", requestError);
      setError(requestError.response?.data?.message || "Unable to reset password.");
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="user-page">
      <div className="user-heading">
        <div>
          <h1>User Management</h1>
          <p>Create workspace accounts and control access.</p>
        </div>
        <span className="user-count">{users.length} accounts</span>
      </div>

      {error && (
        <p className="user-feedback user-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="user-feedback user-success" role="status">
          {notice}
        </p>
      )}

      <section className="user-card">
        <h2>Add a workspace user</h2>
        <p>New accounts can only work on tasks assigned to them.</p>
        <form className="user-form" onSubmit={createUser}>
          <label>
            Name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
              autoComplete="name"
              required
            />
          </label>
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={254}
              autoComplete="email"
              required
            />
          </label>
          <label>
            Temporary password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              maxLength={72}
              pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,72}"
              title="Use at least 8 characters with an uppercase letter, a lowercase letter, and a number."
              autoComplete="new-password"
              required
            />
          </label>
          <button type="submit" disabled={isSaving}>
            {isSaving ? "Creating..." : "Create user"}
          </button>
        </form>
        <small className="user-password-hint">
          Use at least 8 characters, including uppercase and lowercase letters and a number.
          Share it securely with the user.
        </small>
      </section>

      <section className="user-card">
        <div className="user-list-heading">
          <div>
            <h2>Workspace accounts</h2>
            <p>Inactive accounts cannot sign in or access assigned tasks.</p>
          </div>
        </div>

        <div className="user-table-wrapper">
          <table className="user-table">
            <thead>
              <tr>
                <th>NAME</th>
                <th>EMAIL</th>
                <th>ROLE</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="5">Loading accounts...</td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="5">No accounts found.</td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user._id || user.id}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>{user.role === "admin" ? "Administrator" : "User"}</td>
                    <td>
                      <span className={`user-status ${user.isActive ? "active" : "inactive"}`}>
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      {user.role === "user" ? (
                        <div className="user-actions">
                          <button
                            type="button"
                            className="user-status-button"
                            onClick={() => changeUserStatus(user)}
                          >
                            {user.isActive ? "Deactivate" : "Reactivate"}
                          </button>
                          {resettingUserId === user._id ? (
                            <form
                              className="user-reset-form"
                              onSubmit={(event) => resetUserPassword(event, user)}
                            >
                              <input
                                aria-label={`New temporary password for ${user.name}`}
                                type="password"
                                value={resetPassword}
                                onChange={(event) => setResetPassword(event.target.value)}
                                minLength={8}
                                maxLength={72}
                                pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,72}"
                                title="Use at least 8 characters with an uppercase letter, a lowercase letter, and a number."
                                autoComplete="new-password"
                                required
                              />
                              <button type="submit" disabled={isResetting}>
                                {isResetting ? "Resetting..." : "Set password"}
                              </button>
                              <button
                                type="button"
                                className="user-cancel-button"
                                onClick={() => {
                                  setResetPassword("");
                                  setResettingUserId("");
                                }}
                                disabled={isResetting}
                              >
                                Cancel
                              </button>
                            </form>
                          ) : (
                            <button
                              type="button"
                              className="user-status-button"
                              onClick={() => {
                                setResetPassword("");
                                setResettingUserId(user._id);
                              }}
                            >
                              Reset password
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="user-protected-label">Protected</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default Users;

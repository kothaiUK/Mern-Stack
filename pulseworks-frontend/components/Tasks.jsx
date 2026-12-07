import { useCallback, useEffect, useState } from "react";
import api from "../config/api";

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [editId, setEditId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchTasks = useCallback(async () => {
    try {
      const response = await api.get("/tasks");
      setTasks(Array.isArray(response.data) ? response.data : []);
      setError("");
    } catch (requestError) {
      console.error("Task fetch error:", requestError);
      setError(requestError.response?.data?.message || "Unable to load tasks.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    api
      .get("/tasks")
      .then((response) => {
        if (isActive) {
          setTasks(Array.isArray(response.data) ? response.data : []);
          setError("");
        }
      })
      .catch((requestError) => {
        console.error("Task fetch error:", requestError);
        if (isActive) {
          setError(requestError.response?.data?.message || "Unable to load tasks.");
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
  }, []);

  const resetForm = () => {
    setTitle("");
    setAssignedTo("");
    setPriority("Medium");
    setEditId(null);
  };

  const saveTask = async (event) => {
    event.preventDefault();
    const taskData = {
      title: title.trim(),
      assignedTo: assignedTo.trim(),
      priority,
    };

    if (!taskData.title || !taskData.assignedTo) {
      setError("Enter both a task title and an assignee.");
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      if (editId) {
        await api.put(`/tasks/${editId}`, taskData);
      } else {
        await api.post("/tasks", taskData);
      }

      resetForm();
      await fetchTasks();
    } catch (requestError) {
      console.error("Task save error:", requestError);
      setError(requestError.response?.data?.message || "Unable to save task.");
    } finally {
      setIsSaving(false);
    }
  };

  const editTask = (task) => {
    setTitle(task.title);
    setAssignedTo(task.assignedTo);
    setPriority(task.priority);
    setEditId(task._id);
    setError("");
  };

  const deleteTask = async (id) => {
    if (!window.confirm("Delete this task?")) {
      return;
    }

    setError("");
    try {
      await api.delete(`/tasks/${id}`);
      if (editId === id) {
        resetForm();
      }
      await fetchTasks();
    } catch (requestError) {
      console.error("Task delete error:", requestError);
      setError(requestError.response?.data?.message || "Unable to delete task.");
    }
  };

  const updateStatus = async (id, status) => {
    setError("");
    try {
      const response = await api.put(`/tasks/${id}`, { status });
      setTasks((currentTasks) =>
        currentTasks.map((task) => (task._id === id ? response.data : task))
      );
    } catch (requestError) {
      console.error("Task status update error:", requestError);
      setError(requestError.response?.data?.message || "Unable to update task status.");
    }
  };

  const pendingCount = tasks.filter((task) => task.status === "Pending").length;
  const inProgressCount = tasks.filter((task) => task.status === "In Progress").length;
  const completedCount = tasks.filter((task) => task.status === "Completed").length;

  return (
    <div className="task-page">
      <div className="task-heading">
        <div>
          <h1>Task Management</h1>
          <p>Create, assign and track your team tasks.</p>
        </div>
        <div className="task-total">
          <strong>{isLoading ? "—" : tasks.length}</strong>
          <small>Total Tasks</small>
        </div>
      </div>

      {error && (
        <div className="task-feedback" role="alert">
          {error}
        </div>
      )}

      <div className="task-form-card">
        <div className="task-form-heading">
          <div>
            <h3>{editId ? "Edit Task" : "Create New Task"}</h3>
            <p>Keep work clear, assigned, and moving forward.</p>
          </div>
          {editId && <span className="editing-badge">Editing</span>}
        </div>

        <form onSubmit={saveTask} className="task-form">
          <div className="task-field">
            <label htmlFor="task-title">Task Title</label>
            <input
              id="task-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Prepare monthly report"
              maxLength={120}
              required
            />
          </div>

          <div className="task-field">
            <label htmlFor="task-assignee">Assigned To</label>
            <input
              id="task-assignee"
              value={assignedTo}
              onChange={(event) => setAssignedTo(event.target.value)}
              placeholder="Employee name"
              maxLength={100}
              required
            />
          </div>

          <div className="task-field">
            <label htmlFor="task-priority">Priority</label>
            <select
              id="task-priority"
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
          </div>

          <div className="task-form-actions">
            <button type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : editId ? "Save Changes" : "Add Task"}
            </button>
            {editId && (
              <button
                type="button"
                className="task-cancel"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="task-summary">
        <div>
          <strong>{tasks.length}</strong>
          <span>All Tasks</span>
        </div>
        <div>
          <strong>{pendingCount}</strong>
          <span>Pending</span>
        </div>
        <div>
          <strong>{inProgressCount}</strong>
          <span>In Progress</span>
        </div>
        <div>
          <strong>{completedCount}</strong>
          <span>Completed</span>
        </div>
      </div>

      <div className="task-list-card">
        <div className="task-list-heading">
          <div>
            <h3>Task List</h3>
            <p>Your team’s latest priorities and progress.</p>
          </div>
          <span>{tasks.length} total</span>
        </div>

        <div className="task-table-wrapper">
          <table className="task-table">
            <thead>
              <tr>
                <th>TASK</th>
                <th>ASSIGNED TO</th>
                <th>PRIORITY</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="5">Loading tasks...</td>
                </tr>
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan="5">No tasks yet. Create your first task above.</td>
                </tr>
              ) : (
                tasks.map((task) => (
                  <tr key={task._id}>
                    <td className="task-title-cell">{task.title}</td>
                    <td>{task.assignedTo}</td>
                    <td>
                      <span className={`priority ${task.priority.toLowerCase()}`}>
                        {task.priority}
                      </span>
                    </td>
                    <td>
                      <select
                        className="status-select"
                        aria-label={`Status for ${task.title}`}
                        value={task.status}
                        onChange={(event) =>
                          updateStatus(task._id, event.target.value)
                        }
                      >
                        <option>Pending</option>
                        <option>In Progress</option>
                        <option>Completed</option>
                      </select>
                    </td>
                    <td>
                      <div className="task-actions">
                        <button
                          type="button"
                          className="task-edit"
                          onClick={() => editTask(task)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="task-delete"
                          onClick={() => deleteTask(task._id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Tasks;

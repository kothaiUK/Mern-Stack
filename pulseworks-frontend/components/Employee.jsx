
import { useState, useEffect } from "react";
import api from "../config/api";
import { useForm } from "react-hook-form";

function Employee() {
  const [employees, setEmployees] = useState([]);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const response = await api.get("/employees");
      setEmployees(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Fetch error:", error);
      alert("Unable to fetch employees. Check your backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isActive = true;

    api
      .get("/employees")
      .then((response) => {
        if (isActive) {
          setEmployees(Array.isArray(response.data) ? response.data : []);
        }
      })
      .catch((error) => {
        console.error("Fetch error:", error);
        if (isActive) {
          alert("Unable to fetch employees. Check your backend.");
        }
      })
      .finally(() => {
        if (isActive) {
          setLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const saveEmployee = async (data) => {
    try {
      if (editId) {
        await api.put(`/employees/${editId}`, data);
      } else {
        await api.post("/employees", data);
      }

      reset({ name: "", email: "" });
      setEditId(null);
      await fetchEmployees();
      alert(editId ? "Employee updated!" : "Employee added!");
    } catch (error) {
      alert(error.response?.data?.message || "Unable to save employee.");
    }
  };

  const editEmployee = (employee) => {
    reset({
      name: employee.name,
      email: employee.email,
    });
    setEditId(employee._id);
  };

  const deleteEmployee = async (id) => {
    if (!window.confirm("Are you sure you want to delete this employee?")) {
      return;
    }

    try {
      await api.delete(`/employees/${id}`);
      await fetchEmployees();
      alert("Employee deleted!");
    } catch (error) {
      alert(error.response?.data?.message || "Unable to delete employee.");
    }
  };

  const cancelEdit = () => {
    reset({ name: "", email: "" });
    setEditId(null);
  };

  return (
    <div className="employee-page">
      <div className="employee-heading">
        <div>
          <h1>Employee Management</h1>
          <p>Add and manage your organization team members.</p>
        </div>
        <div className="employee-count">
          <span>{employees.length}</span>
          <small>Total Employees</small>
        </div>
      </div>

      <div className="employee-form-card">
        <h3>{editId ? "Edit Employee" : "Add New Employee"}</h3>

        <form onSubmit={handleSubmit(saveEmployee)}>
          <div className="employee-inputs">
            <div className="form-field">
              <label>Employee Name</label>
              <input
                type="text"
                placeholder="Enter employee name"
                {...register("name", {
                  required: "Employee name is required",
                })}
              />
              {errors.name && <small className="error">{errors.name.message}</small>}
            </div>

            <div className="form-field">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter email address"
                {...register("email", {
                  required: "Email is required",
                })}
              />
              {errors.email && <small className="error">{errors.email.message}</small>}
            </div>

            <div className="employee-buttons">
              <button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : editId ? "Update Employee" : "Add Employee"}
              </button>

              {editId && (
                <button type="button" className="cancel-btn" onClick={cancelEdit}>
                  Cancel
                </button>
              )}
            </div>
          </div>
        </form>
      </div>

      <div className="employee-table-card">
        <div className="table-heading">
          <h3>Team Members</h3>
          <span>{employees.length} Members</span>
        </div>

        <div className="table-wrapper">
          <table className="employee-table">
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>EMAIL ADDRESS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="3">Loading employees...</td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan="3">No employees found. Add your first employee above.</td>
                </tr>
              ) : (
                employees.map((employee) => (
                  <tr key={employee._id}>
                    <td>
                      <div className="employee-name">
                        <span className="employee-avatar">
                          {employee.name?.charAt(0)?.toUpperCase()}
                        </span>
                        <strong>{employee.name}</strong>
                      </div>
                    </td>
                    <td>{employee.email}</td>
                    <td>
                      <div className="action-buttons">
                        <button className="edit-btn" onClick={() => editEmployee(employee)}>
                          Edit
                        </button>
                        <button className="delete-btn" onClick={() => deleteEmployee(employee._id)}>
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

export default Employee;

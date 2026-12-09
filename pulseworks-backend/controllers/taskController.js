const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");
const Task = require("../models/Task");
const User = require("../models/User");
const { notifyAdmins, notifyUser } = require("../realtime/socketServer");

const taskStatuses = ["Pending", "In Progress", "Completed"];
const adminTaskFields = new Set(["title", "assignedUser", "priority", "status"]);

const getErrorStatus = (error) => {
  if (error.name === "ValidationError") {
    return 400;
  }

  if (error.code === 11000) {
    return 409;
  }

  return 500;
};

const getTasks = async (req, res) => {
  try {
    const filter =
      req.user.role === "admin" ? {} : { assignedUser: req.user.id };
    const tasks = await Task.find(filter).sort({ createdAt: -1 });
    res.status(200).json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getTaskById = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid task id" });
  }

  try {
    const filter =
      req.user.role === "admin"
        ? { _id: req.params.id }
        : { _id: req.params.id, assignedUser: req.user.id };
    const task = await Task.findOne(filter);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    res.status(200).json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createTask = async (req, res) => {
  const { title, assignedUser, priority } = req.body || {};
  if (
    typeof title !== "string" ||
    !title.trim() ||
    typeof assignedUser !== "string" ||
    !mongoose.isValidObjectId(assignedUser)
  ) {
    return res.status(400).json({ message: "Enter a task title and choose an active user" });
  }

  try {
    const assignee = await User.findOne({
      _id: assignedUser,
      isActive: true,
    }).select("name");
    if (!assignee) {
      return res.status(400).json({ message: "Choose an active user" });
    }

    const task = await Task.create({
      title: title.trim(),
      assignedTo: assignee.name,
      assignedUser: assignee.id,
      createdBy: req.user.id,
      priority,
    });
    await notifyUser(req.app.get("io"), assignee.id, "task:changed", {
      notificationId: randomUUID(),
      taskId: task.id,
      taskTitle: task.title,
      action: "assigned",
      changedBy: req.user.name,
      changedAt: new Date().toISOString(),
    });
    res.status(201).json(task);
  } catch (error) {
    res.status(getErrorStatus(error)).json({ message: error.message });
  }
};

const updateTask = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid task id" });
  }

  const updates = req.body || {};
  if (req.user.role !== "admin") {
    const keys = Object.keys(updates);
    if (
      keys.length !== 1 ||
      keys[0] !== "status" ||
      !taskStatuses.includes(updates.status)
    ) {
      return res.status(403).json({ message: "You can only update the status of your assigned tasks" });
    }

    try {
      const taskFilter = {
        _id: req.params.id,
        assignedUser: req.user.id,
      };
      const task = await Task.findOneAndUpdate(
        { ...taskFilter, status: { $ne: updates.status } },
        { status: updates.status },
        { new: true, runValidators: true }
      );
      if (!task) {
        const unchangedTask = await Task.findOne(taskFilter);
        if (!unchangedTask) {
          return res.status(404).json({ message: "Task not found" });
        }
        return res.status(200).json(unchangedTask);
      }

      await notifyAdmins(req.app.get("io"), "task:status-changed", {
        notificationId: randomUUID(),
        taskId: task.id,
        taskTitle: task.title,
        changedBy: req.user.name,
        status: task.status,
        changedAt: new Date().toISOString(),
      });

      return res.status(200).json(task);
    } catch (error) {
      return res.status(getErrorStatus(error)).json({ message: error.message });
    }
  }

  const keys = Object.keys(updates);
  if (
    keys.length === 0 ||
    keys.some((key) => !adminTaskFields.has(key))
  ) {
    return res.status(400).json({ message: "Invalid task update" });
  }

  try {
    const updateData = { ...updates };
    if (Object.prototype.hasOwnProperty.call(updateData, "assignedUser")) {
      if (
        typeof updateData.assignedUser !== "string" ||
        !mongoose.isValidObjectId(updateData.assignedUser)
      ) {
        return res.status(400).json({ message: "Choose an active user" });
      }

      const assignee = await User.findOne({
        _id: updateData.assignedUser,
        isActive: true,
      }).select("name");
      if (!assignee) {
        return res.status(400).json({ message: "Choose an active user" });
      }
      updateData.assignedTo = assignee.name;
    }

    const previousTask = await Task.findById(req.params.id).select(
      "assignedUser title"
    );
    if (!previousTask) {
      return res.status(404).json({ message: "Task not found" });
    }

    const task = await Task.findByIdAndUpdate(req.params.id, updateData, {
      runValidators: true,
      returnDocument: "after",
    });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const previousAssigneeId = previousTask.assignedUser?.toString();
    const currentAssigneeId = task.assignedUser?.toString();
    const notificationBase = {
      notificationId: randomUUID(),
      taskId: task.id,
      taskTitle: task.title,
      changedBy: req.user.name,
      changedAt: new Date().toISOString(),
    };

    if (previousAssigneeId && previousAssigneeId !== currentAssigneeId) {
      await notifyUser(
        req.app.get("io"),
        previousAssigneeId,
        "task:changed",
        { ...notificationBase, taskTitle: previousTask.title, action: "unassigned" }
      );
    }

    if (currentAssigneeId) {
      await notifyUser(req.app.get("io"), currentAssigneeId, "task:changed", {
        ...notificationBase,
        action: previousAssigneeId === currentAssigneeId ? "updated" : "assigned",
      });
    }

    res.status(200).json(task);
  } catch (error) {
    res.status(getErrorStatus(error)).json({ message: error.message });
  }
};

const deleteTask = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid task id" });
  }

  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (task.assignedUser) {
      await notifyUser(
        req.app.get("io"),
        task.assignedUser.toString(),
        "task:changed",
        {
          notificationId: randomUUID(),
          taskId: task.id,
          taskTitle: task.title,
          action: "deleted",
          changedBy: req.user.name,
          changedAt: new Date().toISOString(),
        }
      );
    }

    res.status(200).json({ message: "Task deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
};

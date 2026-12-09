const express = require("express");
const router = express.Router();
const requireAdmin = require("../middleware/requireAdmin");

const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
} = require("../controllers/taskController");

router.get("/", getTasks);
router.get("/:id", getTaskById);
router.post("/", requireAdmin, createTask);
router.put("/:id", updateTask);
router.delete("/:id", requireAdmin, deleteTask);

module.exports = router;

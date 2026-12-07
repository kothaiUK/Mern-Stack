const Employee = require("../models/employee");
const File = require("../models/File");
const Task = require("../models/Task");

const getDashboardStats = async (req, res) => {
  try {
    const [employeeCount, fileCount, taskStatusCounts] = await Promise.all([
      Employee.countDocuments(),
      File.countDocuments(),
      Task.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const counts = {
      Pending: 0,
      "In Progress": 0,
      Completed: 0,
    };

    taskStatusCounts.forEach(({ _id, count }) => {
      if (Object.prototype.hasOwnProperty.call(counts, _id)) {
        counts[_id] = count;
      }
    });

    res.status(200).json({
      employeeCount,
      totalTasks: counts.Pending + counts["In Progress"] + counts.Completed,
      activeTasks: counts.Pending + counts["In Progress"],
      completedTasks: counts.Completed,
      uploadCount: fileCount,
      tasksByStatus: counts,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getDashboardStats };

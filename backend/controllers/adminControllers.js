const User = require("../models/User");
const Task = require("../models/Task");

exports.getOverview = async (_req, res) => {
  try {
    const [users, tasks, admins, completedTasks, recentUsers] = await Promise.all([
      User.countDocuments(),
      Task.countDocuments(),
      User.countDocuments({ role: "admin" }),
      Task.countDocuments({ status: "done" }),
      User.find().select("-password").sort({ createdAt: -1 }).limit(8),
    ]);

    res.status(200).json({
      status: true,
      overview: { users, tasks, admins, completedTasks },
      recentUsers,
      msg: "Admin overview loaded",
    });
  }
  catch (err) {
    console.error("Admin overview failed:", err.message);
    return res.status(500).json({ status: false, msg: "Unable to load admin overview" });
  }
};

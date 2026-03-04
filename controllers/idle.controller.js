const IdleTime = require("../models/IdleTime");

exports.storeIdleTime = async (req, res) => {
  try {
    const { employee_id, idle_duration } = req.body;

    if (!employee_id || idle_duration === undefined) {
      return res.status(400).json({
        message: "employee_id and idle_duration are required"
      });
    }

    const idleEntry = new IdleTime({
      employee_id,
      idle_duration
    });

    await idleEntry.save();

    res.status(201).json({
      message: "Idle time recorded successfully",
      data: idleEntry
    });
  } catch (error) {
    console.error("Idle Time Error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
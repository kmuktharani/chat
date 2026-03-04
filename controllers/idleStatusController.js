const Attendance = require("../models/Attendance");

exports.updateIdleStatus = async (req, res) => {
    try {
        const { employeeId,attendanceId, idleSeconds, isIdle, timestamp } = req.body;

        if (!employeeId) {
            return res.status(400).json({ message: "employeeId is required" });
        }

        const today = new Date().toISOString().split("T")[0];

        let attendance = await Attendance.findById(attendanceId);

        if (!attendance) {
            res.status(404).json({ message: "Attendance record not found"});

        } else {

            attendance.status = isIdle ? "idle" : "active";
            attendance.lastIdleStatusUpdate = timestamp;
        }

        await attendance.save();

        res.json({
            success: true,
            // status: attendance.status
        });
    } catch (error) {
        console.error("Idle Status Error:", error);
        res.status(500).json({ message: "Server error" });
    }
};
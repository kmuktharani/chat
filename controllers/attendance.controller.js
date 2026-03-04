const attendanceService = require('../services/attendance.service');

const checkIn = async (req, res) => {
    try {
        const employeeId = req.user.id;
        console.log("👤 Employee ID for Check-In:", employeeId);
        const attendance = await attendanceService.checkIn(employeeId);
        console.log("✅ Check-In Successful:", attendance);

        res.status(200).json({
            success: true,
            message: "Checked in successfully",
            data: attendance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const checkOut = async (req, res) => {
    try {
        const employeeId = req.user.id;
        const attendance = await attendanceService.checkOut(employeeId);

        res.status(200).json({
            success: true,
            message: "Checked out successfully",
            data: attendance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const startBreak = async (req, res) => {
    try {
        const employeeId = req.user.id;
        const attendance = await attendanceService.startBreak(employeeId);

        res.status(200).json({
            success: true,
            message: "Break started",
            data: attendance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const endBreak = async (req, res) => {
    try {
        const employeeId = req.user.id;
        const attendance = await attendanceService.endBreak(employeeId);

        res.status(200).json({
            success: true,
            message: "Break ended",
            data: attendance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const getCurrentSession = async (req, res) => {
    try {
        const employeeId = req.user.id;

        const session = await attendanceService.getCurrentSession(employeeId);
        console.log(session);

        return res.status(200).json({
            success: true,
            data: session || null
        });

    } catch (error) {
        console.error("Get Current Session Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


const getAttendance = async (req, res) => {
    try {
        const employeeId = req.query.employeeId || req.user.id;
        const { date, page = 1, limit = 10 } = req.query;

        const result = await attendanceService.getAttendanceRecords(
            employeeId,
            date,
            parseInt(page),
            parseInt(limit)
        );

        res.status(200).json({
            success: true,
            ...result
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    checkIn,
    checkOut,
    startBreak,
    endBreak,
    getCurrentSession,   // 👈 added here
    getAttendance
};
const Attendance = require('../models/attendance');

const getISTTime = () => new Date();

const getISTDate = () => {
    const now = new Date();
    return new Date(Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate()
    ));
};

const checkIn = async (employeeId) => {
    const today = getISTDate();

    const existing = await Attendance.findOne({ employeeId, date: today });
    if (existing && existing.checkIn) {
        throw new Error('Already checked in today');
    }

    return await Attendance.findOneAndUpdate(
        { employeeId, date: today },
        { checkIn: getISTTime(), status: 'checked-in' },
        { new: true, upsert: true }
    );
};

const checkOut = async (employeeId) => {
    const today = getISTDate();

    const attendance = await Attendance.findOne({ employeeId, date: today });
    if (!attendance || !attendance.checkIn) {
        throw new Error('No check-in found for today');
    }
    if (attendance.checkOut) {
        throw new Error('Already checked out');
    }

    // Auto-end active break if on break
    if (attendance.status === 'on-break') {
        const lastBreak = attendance.breaks[attendance.breaks.length - 1];
        lastBreak.endTime = getISTTime();
        lastBreak.duration = (lastBreak.endTime - lastBreak.startTime) / (1000 * 60);
        attendance.totalBreakTime += lastBreak.duration;
    }

    const checkOutTime = getISTTime();
    const workHours = (checkOutTime - attendance.checkIn) / (1000 * 60 * 60);
    const totalWorkHours = workHours - (attendance.totalBreakTime / 60);

    attendance.checkOut = checkOutTime;
    attendance.totalWorkHours = totalWorkHours;
    attendance.status = 'checked-out';
    
    return await attendance.save();
};

const startBreak = async (employeeId) => {
    const today = getISTDate();

    const attendance = await Attendance.findOne({ employeeId, date: today });
    if (!attendance || !attendance.checkIn) {
        throw new Error('Check in first');
    }
    if (attendance.status === 'on-break') {
        throw new Error('Already on break');
    }

    attendance.breaks.push({ startTime: getISTTime() });
    attendance.status = 'on-break';
    
    return await attendance.save();
};

const endBreak = async (employeeId) => {
    const today = getISTDate();

    const attendance = await Attendance.findOne({ employeeId, date: today });
    if (!attendance || attendance.status !== 'on-break') {
        throw new Error('No active break found');
    }

    const lastBreak = attendance.breaks[attendance.breaks.length - 1];
    lastBreak.endTime = getISTTime();
    lastBreak.duration = (lastBreak.endTime - lastBreak.startTime) / (1000 * 60);

    attendance.totalBreakTime += lastBreak.duration;
    attendance.status = 'checked-in';
    
    return await attendance.save();
};
const getCurrentSession = async (employeeId) => {
    // find open session
    const session = await Attendance.findOne({
        employeeId,
        checkOut: null
    }).sort({ checkIn: -1 });

    if (!session) return null;

    return {
        checkIn: session.checkIn,
        checkOut: session.checkOut,
        status: session.status,
        idleTotalTime: session.idleTotalTime || 0,
        idleEvents: session.idleEvents || [],
        breakEvents: session.breakEvents || []
    };
};

const getAttendanceRecords = async (employeeId, date = null, page = 1, limit = 10) => {
    const query = { employeeId };
    if (date) {
        const targetDate = new Date(date);
        query.date = new Date(Date.UTC(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()));
    }
    
    const skip = (page - 1) * limit;
    const total = await Attendance.countDocuments(query);
    const attendance = await Attendance.find(query)
        .populate('employeeId', 'firstName lastName username')
        .sort({ date: -1 })
        .skip(skip)
        .limit(limit);

    return {
        attendance,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        }
    };
};

const getAttendanceByDateRange = async (employeeId, startDate, endDate) => {
    return await Attendance.find({
        employeeId,
        date: { $gte: new Date(startDate), $lte: new Date(endDate) }
    });
};

const getTodayAttendance = async (employeeId) => {
    const today = getISTDate();
    return await Attendance.findOne({ employeeId, date: today });
};

const getAttendanceByRole = async (userId, userRole, filters = {}) => {
    const User = require('../models/user');
    const { date, page = 1, limit = 10 } = filters;

    const roleHierarchy = {
        admin: ['hr', 'manager', 'team_lead', 'employee'],
        hr: ['manager', 'team_lead', 'employee'],
        manager: ['team_lead', 'employee']
    };

    let query = {};

    if (roleHierarchy[userRole]) {
        const users = await User.find({
            role: { $in: [...roleHierarchy[userRole], userRole] },
            isDeleted: false
        }).select('_id');
        query.employeeId = { $in: users.map(u => u._id) };
    } else if (userRole === 'team_lead') {
        const teamLead = await User.findById(userId).select('team');
        const teamMembers = await User.find({
            $or: [
                { _id: userId },
                { team: teamLead?.team, role: 'employee', isDeleted: false }
            ]
        }).select('_id');
        query.employeeId = { $in: teamMembers.map(u => u._id) };
    } else {
        query.employeeId = userId;
    }

    if (date) {
        const targetDate = new Date(date);
        query.date = new Date(Date.UTC(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()));
    }

    const skip = (page - 1) * limit;
    const [attendance, total] = await Promise.all([
        Attendance.find(query)
            .populate('employeeId', 'firstName lastName username role team')
            .sort({ date: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        Attendance.countDocuments(query)
    ]);

    // Format attendance records
    const formatted = attendance.map(record => {
        const data = {
            ...record,
            totalWorkHours: record.totalWorkHours ? parseFloat(record.totalWorkHours.toFixed(2)) : 0,
            totalBreakTime: record.totalBreakTime ? parseFloat(record.totalBreakTime.toFixed(2)) : 0,
            breaks: record.breaks?.map(b => ({
                ...b,
                duration: b.duration ? parseFloat(b.duration.toFixed(2)) : 0
            })) || []
        };

        // Remove employeeId and team for employee role
        if (userRole === 'employee') {
            delete data.employeeId;
            delete data.team;
        }

        return data;
    });

    // Categorize by date, then by team for admin, hr, manager
    let categorized = formatted;
    if (['admin', 'hr', 'manager'].includes(userRole)) {
        categorized = formatted.reduce((acc, record) => {
            const dateKey = new Date(record.date).toISOString().split('T')[0];
            if (!acc[dateKey]) acc[dateKey] = {};

            const team = record.employeeId?.team || 'No Team';
            if (!acc[dateKey][team]) acc[dateKey][team] = [];
            acc[dateKey][team].push(record);
            return acc;
        }, {});
    } else if (userRole === 'team_lead') {
        // Categorize by date for team lead
        categorized = formatted.reduce((acc, record) => {
            const dateKey = new Date(record.date).toISOString().split('T')[0];
            if (!acc[dateKey]) acc[dateKey] = [];
            acc[dateKey].push(record);
            return acc;
        }, {});
    } else {
        // Categorize by date for employee
        categorized = formatted.reduce((acc, record) => {
            const dateKey = new Date(record.date).toISOString().split('T')[0];
            if (!acc[dateKey]) acc[dateKey] = [];
            acc[dateKey].push(record);
            return acc;
        }, {});
    }

    return {
        attendance: categorized,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        }
    };
};

module.exports = {
    checkIn,
    checkOut,
    startBreak,
    endBreak,
    getAttendanceRecords,
    getAttendanceByDateRange,
    getTodayAttendance,
    getCurrentSession
};

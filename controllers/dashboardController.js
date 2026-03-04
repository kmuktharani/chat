const dashboardService = require("../services/dashboard.service");
const User = require("../models/user");

exports.getRoleDashboard = async (req, res) => {
    const role = (req.user.role || '').toLowerCase().replace(/[_\s]+/g, '');
    
    switch(role) {
        case "admin": return exports.getAdminDashboard(req, res);
        case "hr": return exports.getHrDashboard(req, res);
        case "manager": return exports.getManagerDashboard(req, res);
        case "teamlead": return exports.getTeamLeadDashboard(req, res);
        case "projectmanager": return exports.getProjectManagerDashboard(req, res);
        case "employee": return exports.getEmployeeDashboard(req, res);
        default: return res.status(403).json({ success: false, message: "Invalid role" });
    }
};

exports.getAdminDashboard = async (req, res) => {
    try {
        const [employeeCounts, taskStats, attendanceSummary, monitoringSummary] = await Promise.all([
            dashboardService.getEmployeeCounts(),
            dashboardService.getTaskStats(),
            dashboardService.getAttendanceSummary(),
            dashboardService.getMonitoringSummary()
        ]);
        res.json({ success: true, role: "Admin", data: { employeeCounts, taskStats, attendanceSummary, monitoringSummary } });
    } catch (err) {
        res.status(500).json({ success: false, message: "Failed to fetch admin dashboard data" });
    }
};

exports.getHrDashboard = async (req, res) => {
    try {
        const [employeeCounts, taskStats, attendanceSummary, monitoringSummary] = await Promise.all([
            dashboardService.getEmployeeCounts(),
            dashboardService.getTaskStats(),
            dashboardService.getAttendanceSummary(),
            dashboardService.getMonitoringSummary()
        ]);
        res.json({ success: true, role: "HR", data: { employeeCounts, taskStats, attendanceSummary, monitoringSummary } });
    } catch (err) {
        res.status(500).json({ success: false, message: "Failed to fetch HR dashboard data" });
    }
};

exports.getManagerDashboard = async (req, res) => {
    try {
        const manager = await User.findById(req.user.id).select("department");
        if (!manager) return res.status(404).json({ success: false, message: "Manager not found" });

        const [employeeCounts, taskStats, attendanceSummary, monitoringSummary] = 
            await dashboardService.getDashboardDataByRole(req.user.id, { department: manager.department });

        res.json({ success: true, role: "Manager", department: manager.department, data: { employeeCounts, taskStats, attendanceSummary, monitoringSummary } });
    } catch (err) {
        res.status(500).json({ success: false, message: "Failed to fetch manager dashboard data" });
    }
};

exports.getTeamLeadDashboard = async (req, res) => {
    try {
        const teamLead = await User.findById(req.user.id).select("team department");
        if (!teamLead) return res.status(404).json({ success: false, message: "Team Lead not found" });

        const teamFilter = teamLead.team ? { team: teamLead.team } : { department: teamLead.department };
        const [employeeCounts, taskStats, attendanceSummary, monitoringSummary] = 
            await dashboardService.getDashboardDataByRole(req.user.id, teamFilter);

        res.json({ success: true, role: "Team Lead", team: teamLead.team || teamLead.department, data: { employeeCounts, taskStats, attendanceSummary, monitoringSummary } });
    } catch (err) {
        res.status(500).json({ success: false, message: "Failed to fetch team lead dashboard data" });
    }
};

exports.getProjectManagerDashboard = async (req, res) => {
    try {
        const pm = await User.findById(req.user.id).select("department");
        if (!pm) return res.status(404).json({ success: false, message: "Project Manager not found" });

        const [employeeCounts, taskStats, attendanceSummary, monitoringSummary] = 
            await dashboardService.getDashboardDataByRole(req.user.id, { department: pm.department });

        res.json({ success: true, role: "Project Manager", department: pm.department, data: { employeeCounts, taskStats, attendanceSummary, monitoringSummary } });
    } catch (err) {
        res.status(500).json({ success: false, message: "Failed to fetch project manager dashboard data" });
    }
};

exports.getEmployeeDashboard = async (req, res) => {
    try {
        const employee = await User.findById(req.user.id).select("username firstName lastName department team status");
        if (!employee) return res.status(404).json({ success: false, message: "Employee not found" });

        const [taskStats, attendanceSummary, monitoringSummary] = await Promise.all([
            dashboardService.getTaskStats({ employee: employee.username }),
            dashboardService.getAttendanceSummary({ employeeId: req.user.id }),
            dashboardService.getMonitoringSummary({ UserID: req.user.id })
        ]);
        res.json({
            success: true,
            role: "Employee",
            data: {
                profile: { name: `${employee.firstName} ${employee.lastName}`, department: employee.department, team: employee.team, status: employee.status },
                taskStats,
                attendanceSummary,
                monitoringSummary
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: "Failed to fetch employee dashboard data" });
    }
};

exports.getDashboardStats = (req, res) => {
  const data = dashboardService.getStats();
  res.json(data);
};

exports.getTaskData = (req, res) => {
  const data = dashboardService.getTaskData();
  res.json(data);
};

exports.getProductivityData = (req, res) => {
  const data = dashboardService.getProductivityData();
  res.json(data);
};

exports.getTaskDistribution = (req, res) => {
  const data = dashboardService.getTaskDistribution();
  res.json(data);
};

exports.getAdvancedAdminMetrics = async (req, res) => {
  try {
    const metrics = await dashboardService.getAdvancedAdminMetrics();
    res.json({ success: true, data: metrics });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
const express = require("express");
const router = express.Router();
const { authenticate, authorizeByDesignation } = require("../middleware/auth.middleware");
const dashboardController = require("../controllers/roleDashboard.controller");

// Admin Dashboard - Full access
router.get("/admin", authenticate, authorizeByDesignation("Admin"), dashboardController.getAdminDashboard);

// HR Dashboard - Full access
router.get("/hr", authenticate, authorizeByDesignation("HR"), dashboardController.getHrDashboard);

// Manager Dashboard - Department scoped
router.get("/manager", authenticate, authorizeByDesignation("Manager"), dashboardController.getManagerDashboard);

// Team Lead Dashboard - Team scoped
router.get("/team-lead", authenticate, authorizeByDesignation("Team Lead"), dashboardController.getTeamLeadDashboard);

// Project Manager Dashboard - Department/project scoped
router.get("/project-manager", authenticate, authorizeByDesignation("Project Manager"), dashboardController.getProjectManagerDashboard);

// Employee Dashboard - Self only
router.get("/employee", authenticate, authorizeByDesignation("Employee", "employee"), dashboardController.getEmployeeDashboard);

module.exports = router;

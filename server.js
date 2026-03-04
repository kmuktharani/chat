require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const mongoose = require("mongoose");
const { Server } = require("socket.io");

// Routes
const managerRoutes = require("./routes/manager.routes");
const authRoutes = require("./routes/auth.routes");
const employeeRoutes = require("./routes/employeeRoutes");
const trackerRoutes = require("./routes/tracker.routes");
const idleTrackerRoutes = require("./routes/idleTracker.routes");
const trackerIdleRoutes = require("./routes/idle.routes");
const mailRoutes = require("./routes/mailRoutes");
const attendanceRoutes = require("./routes/attendance.routes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const taskRoutes = require("./routes/taskRoutes");
const worksheetRoutes = require("./routes/worksheetRoutes");
const exportRoutes = require("./routes/exportRoutes");
const chatRoutes = require("./routes/chat.routes");
const monitoringRoutes = require("./routes/monitoring.routes");
const salaryStructureRoutes = require("./routes/salaryStructureRoutes");
const salaryRoutes = require("./routes/salaryRoutes");
const activityRoutes = require("./routes/activityRoutes");
const idleEventRoutes = require("./routes/idleEvent.routes");
const teamRoutes = require("./routes/team.routes");
const blockAppRoutes = require("./routes/blockedRoutes");

// Services
const startHeartbeatMonitor = require("./services/heartbeatMonitor");
const registerSocketHandlers = require("./socket");

const app = express();
const server = http.createServer(app);

// Socket.IO
const io = new Server(server, {
    cors: { origin: "*", methods: ["GET", "POST"] },
});

app.set("io", io);

// Middlewares
app.use(cors());
app.use(express.json());

// API Routes (CLEAR & EXPLICIT)
app.use("/api/auth", authRoutes);
app.use("/api/managers", managerRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/tracker", trackerRoutes);
app.use("/api/tracker/idle", idleTrackerRoutes);
app.use("/api/tracker-status", trackerIdleRoutes);
app.use("/api/mail", mailRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/worksheets", worksheetRoutes);
app.use("/api/export", exportRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/monitoring", monitoringRoutes);
app.use("/api/salary-structure", salaryStructureRoutes);
app.use("/api/salary", salaryRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/activity", activityRoutes);
app.use("/api/idle-events", idleEventRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/blocked", blockAppRoutes);

// Health check
app.get("/", (req, res) => {
    res.send("✅ Backend + WebSocket is running!");
});

// ❗ 404 handler (VERY IMPORTANT)
app.use((req, res) => {
    res.status(404).json({
        message: "Route not found",
        path: req.originalUrl,
        method: req.method,
    });
});

// Server & DB
const PORT = process.env.PORT || 5000;

mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log("✅ MongoDB Connected");

        registerSocketHandlers(io);
        startHeartbeatMonitor();

        server.listen(PORT, () => {
            console.log(`🚀 Server running at http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error("❌ MongoDB connection failed:", err);
        process.exit(1);
    });
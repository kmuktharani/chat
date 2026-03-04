const express = require("express");
const router = express.Router();
const { storeIdleTime } = require("../controllers/idle.controller");

// POST idle time
router.post("/idle-time", storeIdleTime);

module.exports = router;
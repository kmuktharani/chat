const express = require("express");
const router = express.Router();
const { trackActivity } = require("../controllers/activityController");

// POST /api/activity  (this matches your .NET service)
router.post("/activity", trackActivity);

module.exports = router;
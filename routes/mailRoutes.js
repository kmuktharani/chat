const express = require("express");
const { getSentMails, getDrafts, getNotifications, sendMail } = require("../controllers/mailController");
const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();

// Mail routes (protected with JWT auth)
router.get("/sent", authenticate, getSentMails);
router.get("/drafts", authenticate, getDrafts);
router.get("/notifications", authenticate, getNotifications);
router.post("/send", authenticate, sendMail);

module.exports = router;

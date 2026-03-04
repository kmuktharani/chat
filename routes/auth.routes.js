const express = require("express");
const router = express.Router();

const { login, changePassword } = require("../controllers/auth.controller");
const { authenticate } = require("../middleware/auth"); // ✅ Correct import

router.post("/login", login);
router.put("/change-password", authenticate, changePassword); // use 'authenticate' here

module.exports = router;
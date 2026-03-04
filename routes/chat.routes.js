const express = require("express");
const router = express.Router();

const Message = require("../models/message");
const User = require("../models/user");
const { authenticate } = require("../middleware/auth");

/**
 * POST /api/chat/send
 */
router.post("/send", authenticate, async (req, res) => {
  try {
    console.log("🔥 /api/chat/send HIT"); // ✅ DEBUG

    const senderMongoId = req.user.id;
    const senderUsername = req.user.username;

    const { receiverEmployeeId, message } = req.body;

    if (!receiverEmployeeId || !message?.trim()) {
      return res.status(400).json({
        message: "receiverEmployeeId and message are required",
      });
    }

    const receiver = await User.findOne({
      employeeId: receiverEmployeeId,
      isDeleted: false,
    });

    if (!receiver) {
      return res.status(404).json({
        message: "Receiver not found",
      });
    }

    const chatMessage = await Message.create({
      sender: senderMongoId,
      receiver: receiver._id,
      message: message.trim(),
      isRead: false,
    });

    const io = req.app.get("io");
    if (io) {
      io.to(receiver.employeeId).emit("chat:receive", {
        _id: chatMessage._id,
        from: senderUsername,
        message: chatMessage.message,
        createdAt: chatMessage.createdAt,
        isRead: false,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: chatMessage,
    });

  } catch (error) {
    console.error("❌ Chat send error:", error);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
});

module.exports = router;
const User = require("../models/user");
const Message = require("../models/message");

/**
 * POST /api/chat/send
 * Send message using username (DEV-2026-XXX)
 */
exports.sendMessage = async (req, res) => {
  try {
    // ✅ Sender comes from JWT
    const senderId = req.user.userId;

    const { receiverEmployeeId, message } = req.body;

    // 1️⃣ Validate input
    if (!receiverEmployeeId || !message) {
      return res.status(400).json({
        message: "receiverEmployeeId and message are required",
      });
    }

    // 2️⃣ Find receiver by username (FIXED)
    const receiver = await User.findOne({
      username: receiverEmployeeId,   // ✅ FIX HERE
      isDeleted: false,
    });

    if (!receiver) {
      return res.status(404).json({
        message: "Receiver not found",
      });
    }

    // 3️⃣ Save message
    const chatMessage = await Message.create({
      sender: senderId,          // ObjectId from JWT
      receiver: receiver._id,    // Receiver ObjectId
      message,
      isRead: false,
    });

    // 4️⃣ Success response
    res.status(201).json({
      success: true,
      message: "Message sent",
      data: chatMessage,
    });
  } catch (error) {
    console.error("Chat send error:", error);
    res.status(500).json({ message: "Server error" });
  }
};
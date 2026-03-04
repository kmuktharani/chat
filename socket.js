const jwt = require("jsonwebtoken");
const User = require("./models/user");
const Message = require("./models/message");

function registerSocketHandlers(io) {
  io.on("connection", (socket) => {
    console.log("🔌 Socket connected:", socket.id);

    /* =====================================================
       JOIN ROOM
       payload: { token }
    ===================================================== */
    socket.on("joinRoom", async ({ token }) => {
      try {
        if (!token) {
          return socket.disconnect(true);
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (!decoded?.id) {
          return socket.disconnect(true);
        }

        const user = await User.findById(decoded.id);

        if (!user || user.isDeleted) {
          return socket.disconnect(true);
        }

        // Attach user info to socket
        socket.userId = user._id.toString();
        socket.employeeId = user.employeeId;

        // ✅ IMPORTANT: room name = MongoDB _id (consistent)
        socket.join(socket.userId);

        await User.findByIdAndUpdate(user._id, {
          isOnline: true,
          lastActive: new Date(),
        });

        console.log(`✅ ${user.employeeId} joined room ${socket.userId}`);

      } catch (err) {
        console.error("❌ joinRoom error:", err.message);
        socket.disconnect(true);
      }
    });

    /* =====================================================
       SEND MESSAGE
       payload: { toEmployeeId, message }
    ===================================================== */
    socket.on("sendMessage", async ({ toEmployeeId, message }) => {
      try {
        if (!socket.userId || !socket.employeeId) return;
        if (!toEmployeeId || !message?.trim()) return;

        const receiver = await User.findOne({
          employeeId: toEmployeeId,
          isDeleted: false,
        });

        if (!receiver) return;

        const msg = await Message.create({
          sender: socket.userId,
          receiver: receiver._id,
          message: message.trim(),
          isRead: false,
        });

        const payload = {
          _id: msg._id,
          sender: {
            id: socket.userId,
            employeeId: socket.employeeId,
          },
          receiver: {
            id: receiver._id,
            employeeId: receiver.employeeId,
          },
          message: msg.message,
          createdAt: msg.createdAt,
          isRead: false,
        };

        // ✅ Send to receiver room (Mongo _id)
        io.to(receiver._id.toString()).emit("chat:receive", payload);

        // ✅ Confirm only to sender socket
        socket.emit("chat:sent", payload);

      } catch (err) {
        console.error("❌ sendMessage error:", err.message);
      }
    });

    /* =====================================================
       READ RECEIPT
       payload: { messageId }
    ===================================================== */
    socket.on("chat:read", async ({ messageId }) => {
      try {
        if (!socket.userId || !messageId) return;

        const msg = await Message.findById(messageId);
        if (!msg) return;

        if (msg.isRead) return;

        msg.isRead = true;
        await msg.save();

        // Notify sender
        io.to(msg.sender.toString()).emit("chat:read", {
          messageId,
          by: socket.employeeId,
        });

      } catch (err) {
        console.error("❌ chat:read error:", err.message);
      }
    });

    /* =====================================================
       TYPING INDICATOR
       payload: { toEmployeeId, isTyping }
    ===================================================== */
    socket.on("typing", async ({ toEmployeeId, isTyping }) => {
      try {
        if (!socket.employeeId || !toEmployeeId) return;

        const receiver = await User.findOne({
          employeeId: toEmployeeId,
          isDeleted: false,
        });

        if (!receiver) return;

        io.to(receiver._id.toString()).emit("typing", {
          from: socket.employeeId,
          isTyping: Boolean(isTyping),
        });

      } catch (err) {
        console.error("❌ typing error:", err.message);
      }
    });

    /* =====================================================
       DISCONNECT
    ===================================================== */
    socket.on("disconnect", async () => {
      try {
        if (socket.userId) {
          await User.findByIdAndUpdate(socket.userId, {
            isOnline: false,
            lastActive: new Date(),
          });

          console.log(`❌ ${socket.employeeId} disconnected`);
        }
      } catch (err) {
        console.error("❌ disconnect error:", err.message);
      }
    });
  });
}

module.exports = registerSocketHandlers;
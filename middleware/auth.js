// middleware/auth.js
const { verifyToken } = require("../utils/jwt");

const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authorization token missing" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = verifyToken(token);

    // ✅ FIXED PAYLOAD CHECK
    if (!decoded || !decoded.id || !decoded.username || !decoded.role) {
      return res.status(401).json({ message: "Invalid token payload" });
    }

    // ✅ Attach user correctly
    req.user = {
      id: decoded.id,
      username: decoded.username,
      role: decoded.role,
    };

    next();
  } catch (err) {
    console.error("Auth middleware error:", err.message);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

module.exports = { authenticate };
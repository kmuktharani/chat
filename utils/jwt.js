const jwt = require("jsonwebtoken");

// Ensure secret exists
const SECRET = process.env.JWT_SECRET;
if (!SECRET) {
  throw new Error("❌ JWT_SECRET is not defined in environment variables");
}

/**
 * Generate JWT token
 * REQUIRED payload fields:
 * { id, username, role }
 */
function generateToken(payload) {
  if (!payload || !payload.id || !payload.username || !payload.role) {
    throw new Error("❌ JWT payload must include id, username, and role");
  }

  return jwt.sign(
    {
      id: payload.id,            // ✅ STANDARDIZED
      username: payload.username,
      role: payload.role,
    },
    SECRET,
    { expiresIn: "8h" }
  );
}

/**
 * Verify JWT token
 * RETURNS decoded payload
 */
function verifyToken(token) {
  if (!token) {
    throw new Error("❌ Token is required");
  }

  return jwt.verify(token, SECRET);
}

module.exports = {
  generateToken,
  verifyToken,
};
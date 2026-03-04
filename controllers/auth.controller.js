const { generateToken } = require("../utils/jwt");
const User = require("../models/user");

/**
 * LOGIN
 */
const login = async (req, res) => {
  try {
    const { email, username, password } = req.body;

    // 1️⃣ Validate input
    if ((!email && !username) || !password) {
      return res.status(400).json({
        success: false,
        message: "Email/Username and password are required",
      });
    }

    // 2️⃣ Find user
    const user = await User.findOne({
      $or: [{ email }, { username }],
      isDeleted: false,
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    // 3️⃣ Compare password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    // 4️⃣ Generate JWT (✅ EXACT PAYLOAD)
    const token = generateToken({
      id: user._id.toString(),     // ✅ REQUIRED
      username: user.username,     // ✅ REQUIRED
      role: user.role,             // ✅ REQUIRED
    });

    // 5️⃣ Update last active timestamp
    await User.findByIdAndUpdate(user._id, {
      lastActive: new Date(),
    });

    // 6️⃣ Success response
    return res.status(200).json({
      success: true,
      message: "Login successful",
      email: user.email,
      username: user.username,
      role: user.role,
      token,
      userId: user._id, // for frontend reference only
    });

  } catch (error) {
    console.error("LOGIN ERROR:", error.message);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

/**
 * CHANGE PASSWORD (placeholder)
 */
const changePassword = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Change password endpoint works",
  });
};

module.exports = { login, changePassword };
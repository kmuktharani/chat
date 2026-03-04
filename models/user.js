const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

/**
 * Department → Code mapping
 */
const departmentCodes = {
  developer: "DEV",
  manager: "MNG",
  employee: "EMP",
  hr: "HR",
  admin: "ADM",
  tester: "TST",
};

function getDepartmentCode(department) {
  return departmentCodes[department?.toLowerCase()] || "EMP";
}

/**
 * USER SCHEMA
 */
const userSchema = new mongoose.Schema(
  {
    /**
     * ✅ BUSINESS EMPLOYEE ID
     * Format: EMP-2026-001
     * Auto-generated
     */
    employeeId: {
      type: String,
      unique: true,
      index: true,
    },

    username: {
      type: String,
      trim: true,
      uppercase: true,
    },

    firstName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
    },

    lastName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        "Please use a valid email address",
      ],
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false, // ✅ keep, but must select explicitly on login
    },

    role: {
      type: String,
      enum: ["admin", "manager", "employee", "hr"],
      default: "employee",
      lowercase: true,
      index: true,
    },

    department: {
      type: String,
      required: true,
      lowercase: true,
      index: true,
    },

    isOnline: {
      type: Boolean,
      default: false,
    },

    lastActive: {
      type: Date,
      default: Date.now,
    },

    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

/**
 * 🔹 Compound index
 */
userSchema.index({ role: 1, isDeleted: 1 });

/**
 * PRE-SAVE HOOK
 * - Generate EMP-2026-001
 * - Hash password
 */
userSchema.pre("save", async function (next) {
  try {
    /**
     * Auto-generate employeeId (ONLY ON CREATE)
     */
    if (this.isNew && !this.employeeId) {
      const deptCode = getDepartmentCode(this.department);
      const year = new Date().getFullYear();

      const lastUser = await mongoose.model("User").findOne({
        employeeId: new RegExp(`^${deptCode}-${year}-`),
      }).sort({ employeeId: -1 });

      let sequence = 1;
      if (lastUser?.employeeId) {
        sequence = parseInt(lastUser.employeeId.split("-")[2], 10) + 1;
      }

      this.employeeId = `${deptCode}-${year}-${String(sequence).padStart(3, "0")}`;
    }

    /**
     * Hash password if modified
     */
    if (this.isModified("password")) {
      const salt = await bcrypt.genSalt(12);
      this.password = await bcrypt.hash(this.password, salt);
    }

    next();
  } catch (err) {
    next(err);
  }
});

/**
 * PASSWORD COMPARISON
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * REMOVE PASSWORD FROM JSON OUTPUT
 */
userSchema.set("toJSON", {
  transform: function (doc, ret) {
    delete ret.password;
    return ret;
  },
});

/**
 * VIRTUAL: FULL NAME
 */
userSchema.virtual("fullName").get(function () {
  return `${this.firstName} ${this.lastName}`;
});

/**
 * EXPORT MODEL
 */
module.exports = mongoose.models.User || mongoose.model("User", userSchema);
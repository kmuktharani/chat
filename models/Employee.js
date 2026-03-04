const mongoose = require("mongoose");

const employeeSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      required: true,
      unique: true, // prevents duplicates like EMP-2026-001
    },
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      default: "employee",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Employee", employeeSchema);
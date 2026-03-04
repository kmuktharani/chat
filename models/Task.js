const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
  taskId: String,
  title: String,
  employee: { type: String, index: true },
  team: String,
  priority: { type: String, index: true },
  deadline: Date,
  status: {
    type: String,
    default: "Pending",
    index: true
  },
  completedOn: {
    type: Date,
    default: null,
  },
  description: String,
  assignedOn: {
    type: Date,
    default: Date.now,
  }
});

taskSchema.index({ employee: 1, status: 1 });
taskSchema.index({ status: 1, completedOn: -1 });

module.exports = mongoose.model("Task", taskSchema);
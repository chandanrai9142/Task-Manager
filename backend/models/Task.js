const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500,
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 5000,
    default: "",
  },
  checklist: [{
    text: { type: String, required: true, trim: true, maxlength: 200 },
    completed: { type: Boolean, default: false },
  }],
  tags: [{
    type: String,
    trim: true,
    maxlength: 30,
  }],
  recurrence: {
    type: String,
    enum: ["none", "daily", "weekly", "monthly"],
    default: "none",
  },
  title: {
    type: String,
    trim: true,
    maxlength: 100,
    default: "Untitled task",
  },
  status: {
    type: String,
    enum: ["todo", "in-progress", "done"],
    default: "todo",
  },
  priority: {
    type: String,
    enum: ["low", "medium", "high"],
    default: "medium",
  },
  dueDate: {
    type: Date,
    default: null,
  },
  reminderAt: {
    type: Date,
    default: null,
  },
  progress: {
    type: Number,
    min: 0,
    max: 100,
    default: 0,
  },
  attachments: [{
    originalName: { type: String, required: true },
    relativePath: { type: String, default: "" },
    filename: { type: String, required: true },
    url: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedAt: { type: Date, default: Date.now },
  }],
}, {
  timestamps: true
});

taskSchema.index({ user: 1, updatedAt: -1 });
taskSchema.index({ user: 1, reminderAt: 1 });

const Task = mongoose.model("Task", taskSchema);
module.exports = Task;

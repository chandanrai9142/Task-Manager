const Task = require("../models/Task");
const { validateObjectId } = require("../utils/validation");
const fs = require("fs");
const path = require("path");

const VALID_STATUSES = ["todo", "in-progress", "done"];
const VALID_PRIORITIES = ["low", "medium", "high"];
const VALID_RECURRENCES = ["none", "daily", "weekly", "monthly"];
const priorityRank = { high: 3, medium: 2, low: 1 };

const hasField = (body, field) => Object.prototype.hasOwnProperty.call(body, field);

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildTaskData = (body = {}, partial = false) => {
  const data = {};

  if (!partial || hasField(body, "description")) {
    const description = typeof body.description === "string" ? body.description.trim() : "";
    if (!description) return { error: "Description of task not found" };
    if (description.length > 500) return { error: "Task description cannot exceed 500 characters" };
    data.description = description;
  }

  if (hasField(body, "title")) {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title) return { error: "Task title is required" };
    if (title.length > 100) return { error: "Task title cannot exceed 100 characters" };
    data.title = title;
  }

  if (!partial || hasField(body, "notes")) {
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";
    if (notes.length > 5000) return { error: "Task notes cannot exceed 5000 characters" };
    data.notes = notes;
  }

  if (!partial || hasField(body, "checklist")) {
    let checklist = hasField(body, "checklist") ? body.checklist : [];
    if (typeof checklist === "string") {
      try {
        checklist = JSON.parse(checklist);
      } catch (_error) {
        return { error: "Checklist format is invalid" };
      }
    }
    if (!Array.isArray(checklist)) return { error: "Checklist format is invalid" };
    if (checklist.length > 50) return { error: "A task can have up to 50 checklist items" };
    const normalizedChecklist = [];
    for (const item of checklist) {
      const text = typeof item?.text === "string" ? item.text.trim() : "";
      if (!text) continue;
      if (text.length > 200) return { error: "Checklist item cannot exceed 200 characters" };
      normalizedChecklist.push({ text, completed: Boolean(item.completed) });
    }
    data.checklist = normalizedChecklist;

    if (normalizedChecklist.length > 0) {
      data.progress = Math.round((normalizedChecklist.filter(item => item.completed).length / normalizedChecklist.length) * 100);
      if (data.progress === 100) data.status = "done";
      else if (data.status === "done") data.status = "in-progress";
    }
  }

  if (!partial || hasField(body, "tags")) {
    let tags = hasField(body, "tags") ? body.tags : [];
    if (typeof tags === "string") {
      try {
        tags = JSON.parse(tags);
      } catch (_error) {
        tags = tags.split(",");
      }
    }
    if (!Array.isArray(tags)) return { error: "Tags format is invalid" };
    const normalizedTags = [...new Set(tags.map(tag => typeof tag === "string" ? tag.trim().replace(/^#/, "") : "").filter(Boolean))];
    if (normalizedTags.length > 10) return { error: "A task can have up to 10 tags" };
    if (normalizedTags.some(tag => tag.length > 30)) return { error: "Each tag cannot exceed 30 characters" };
    data.tags = normalizedTags;
  }

  if (!partial || hasField(body, "recurrence")) {
    const recurrence = body.recurrence || "none";
    if (!VALID_RECURRENCES.includes(recurrence)) return { error: "Invalid recurrence option" };
    data.recurrence = recurrence;
  }

  if (!partial || hasField(body, "status")) {
    const status = body.status || "todo";
    if (!VALID_STATUSES.includes(status)) return { error: "Invalid task status" };
    data.status = status;
  }

  if (!partial || hasField(body, "priority")) {
    const priority = body.priority || "medium";
    if (!VALID_PRIORITIES.includes(priority)) return { error: "Invalid task priority" };
    data.priority = priority;
  }

  if (!partial || hasField(body, "dueDate")) {
    if (body.dueDate === "" || body.dueDate === null || body.dueDate === undefined) {
      data.dueDate = null;
    } else {
      const dueDate = new Date(body.dueDate);
      if (Number.isNaN(dueDate.getTime()) || dueDate.getUTCFullYear() < 1900 || dueDate.getUTCFullYear() > 9999) return { error: "Invalid due date" };
      data.dueDate = dueDate;
    }
  }

  if (!partial || hasField(body, "reminderAt")) {
    if (body.reminderAt === "" || body.reminderAt === null || body.reminderAt === undefined) {
      data.reminderAt = null;
    } else {
      const reminderAt = new Date(body.reminderAt);
      if (Number.isNaN(reminderAt.getTime()) || reminderAt.getUTCFullYear() < 1900 || reminderAt.getUTCFullYear() > 9999) return { error: "Invalid reminder date and time" };
      data.reminderAt = reminderAt;
    }
  }

  if (!partial || hasField(body, "progress")) {
    const progress = Number(body.progress ?? 0);
    if (!Number.isInteger(progress) || progress < 0 || progress > 100) return { error: "Progress must be a whole number from 0 to 100" };
    data.progress = progress;
    if (progress === 100 && !hasField(body, "status")) data.status = "done";
  }

  if (hasField(body, "checklist") && data.checklist?.length > 0) {
    data.progress = Math.round((data.checklist.filter(item => item.completed).length / data.checklist.length) * 100);
    data.status = data.progress === 100 ? "done" : "in-progress";
  }

  return { data };
};

exports.getTasks = async (req, res) => {
  try {
    const { search = "", status = "all", priority = "all", sort = "updated" } = req.query;
    const filter = { user: req.user.id };

    if (search.trim()) {
      const searchRegex = { $regex: escapeRegex(search.trim()), $options: "i" };
      filter.$or = [{ title: searchRegex }, { description: searchRegex }, { notes: searchRegex }, { tags: searchRegex }];
    }
    if (VALID_STATUSES.includes(status)) filter.status = status;
    if (VALID_PRIORITIES.includes(priority)) filter.priority = priority;

    let tasks = await Task.find(filter).sort(sort === "dueDate" ? { dueDate: 1, updatedAt: -1 } : { updatedAt: -1 });
    if (sort === "priority") {
      tasks = tasks.sort((a, b) => (priorityRank[b.priority || "medium"] || 2) - (priorityRank[a.priority || "medium"] || 2));
    }

    res.status(200).json({ tasks, status: true, msg: "Tasks found successfully.." });
  }
  catch (err) {
    console.error(err);
    return res.status(500).json({ status: false, msg: "Internal Server Error" });
  }
};

exports.getTask = async (req, res) => {
  try {
    if (!validateObjectId(req.params.taskId)) return res.status(400).json({ status: false, msg: "Task id not valid" });

    const task = await Task.findOne({ user: req.user.id, _id: req.params.taskId });
    if (!task) return res.status(404).json({ status: false, msg: "No task found.." });
    res.status(200).json({ task, status: true, msg: "Task found successfully.." });
  }
  catch (err) {
    console.error(err);
    return res.status(500).json({ status: false, msg: "Internal Server Error" });
  }
};

exports.postTask = async (req, res) => {
  try {
    const { data, error } = buildTaskData(req.body);
    if (error) return res.status(400).json({ status: false, msg: error });

    if (!data.title) data.title = data.description.split("\n")[0].slice(0, 100) || "Untitled task";
    const task = await Task.create({ user: req.user.id, ...data });
    res.status(201).json({ task, status: true, msg: "Task created successfully.." });
  }
  catch (err) {
    console.error(err);
    return res.status(500).json({ status: false, msg: "Internal Server Error" });
  }
};

exports.putTask = async (req, res) => {
  try {
    if (!validateObjectId(req.params.taskId)) return res.status(400).json({ status: false, msg: "Task id not valid" });

    const { data, error } = buildTaskData(req.body, true);
    if (error) return res.status(400).json({ status: false, msg: error });
    if (Object.keys(data).length === 0) return res.status(400).json({ status: false, msg: "No task changes provided" });

    const currentTask = await Task.findOne({ user: req.user.id, _id: req.params.taskId });
    if (!currentTask) return res.status(404).json({ status: false, msg: "Task with given id not found" });

    const task = await Task.findOneAndUpdate(
      { user: req.user.id, _id: req.params.taskId },
      { $set: data },
      { new: true, runValidators: true }
    );

    let nextTask = null;
    if (currentTask.status !== "done" && task.status === "done" && task.recurrence !== "none") {
      const shiftDate = (value) => {
        if (!value) return null;
        const shifted = new Date(value);
        if (task.recurrence === "daily") shifted.setUTCDate(shifted.getUTCDate() + 1);
        if (task.recurrence === "weekly") shifted.setUTCDate(shifted.getUTCDate() + 7);
        if (task.recurrence === "monthly") shifted.setUTCMonth(shifted.getUTCMonth() + 1);
        return shifted;
      };

      nextTask = await Task.create({
        user: req.user.id,
        title: task.title,
        description: task.description,
        notes: task.notes,
        checklist: (task.checklist || []).map(item => ({ text: item.text, completed: false })),
        tags: task.tags || [],
        recurrence: task.recurrence,
        status: "todo",
        priority: task.priority,
        dueDate: shiftDate(task.dueDate),
        reminderAt: shiftDate(task.reminderAt),
        progress: 0,
      });
    }

    res.status(200).json({ task, nextTask, status: true, msg: nextTask ? "Task completed and next recurring task created.." : "Task updated successfully.." });
  }
  catch (err) {
    console.error(err);
    return res.status(500).json({ status: false, msg: "Internal Server Error" });
  }
};

exports.uploadAttachments = async (req, res) => {
  try {
    if (!validateObjectId(req.params.taskId)) return res.status(400).json({ status: false, msg: "Task id not valid" });
    if (!req.files || req.files.length === 0) return res.status(400).json({ status: false, msg: "Please choose at least one file" });

    const totalSize = req.files.reduce((total, file) => total + file.size, 0);
    if (totalSize > 10 * 1024 * 1024) {
      req.files.forEach(file => fs.unlink(path.resolve(file.path), () => {}));
      return res.status(413).json({ status: false, msg: "The complete folder/files must be 10 MB or smaller" });
    }

    let relativePaths = [];
    try {
      relativePaths = req.body.relativePaths ? JSON.parse(req.body.relativePaths) : [];
    } catch (_error) {
      relativePaths = [];
    }

    const task = await Task.findOne({ user: req.user.id, _id: req.params.taskId });
    if (!task) {
      req.files.forEach(file => fs.unlink(path.resolve(file.path), () => {}));
      return res.status(404).json({ status: false, msg: "Task with given id not found" });
    }

    const attachments = req.files.map(file => ({
      originalName: file.originalname,
      relativePath: relativePaths[req.files.indexOf(file)] || file.originalname,
      filename: file.filename,
      url: `/uploads/${file.filename}`,
      mimeType: file.mimetype,
      size: file.size,
    }));
    task.attachments.push(...attachments);
    await task.save();
    res.status(201).json({ attachments: task.attachments, task, status: true, msg: "Files attached successfully.." });
  }
  catch (err) {
    console.error(err);
    return res.status(500).json({ status: false, msg: "Unable to attach files" });
  }
};

exports.deleteAttachment = async (req, res) => {
  try {
    if (!validateObjectId(req.params.taskId) || !req.params.attachmentId) return res.status(400).json({ status: false, msg: "Attachment id not valid" });

    const task = await Task.findOne({ user: req.user.id, _id: req.params.taskId });
    if (!task) return res.status(404).json({ status: false, msg: "Task with given id not found" });
    const attachment = validateObjectId(req.params.attachmentId)
      ? task.attachments.id(req.params.attachmentId)
      : task.attachments.find(item => item.filename === req.params.attachmentId);
    if (!attachment) return res.status(404).json({ status: false, msg: "Attachment not found" });

    const filePath = path.resolve(__dirname, "..", "uploads", path.basename(attachment.filename));
    fs.unlink(filePath, () => {});
    task.attachments.pull(attachment._id);
    await task.save();
    res.status(200).json({ task, status: true, msg: "Attachment removed successfully.." });
  }
  catch (err) {
    console.error(err);
    return res.status(500).json({ status: false, msg: "Unable to remove attachment" });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    if (!validateObjectId(req.params.taskId)) return res.status(400).json({ status: false, msg: "Task id not valid" });

    const task = await Task.findOneAndDelete({ user: req.user.id, _id: req.params.taskId });
    if (!task) return res.status(404).json({ status: false, msg: "Task with given id not found" });
    res.status(200).json({ status: true, msg: "Task deleted successfully.." });
  }
  catch (err) {
    console.error(err);
    return res.status(500).json({ status: false, msg: "Internal Server Error" });
  }
};

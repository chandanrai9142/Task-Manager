const express = require("express");
const router = express.Router();
const { getTasks, getTask, postTask, putTask, deleteTask, uploadAttachments, deleteAttachment } = require("../controllers/taskControllers");
const { verifyAccessToken } = require("../middlewares.js");
const upload = require("../middlewares.js/upload");

// Routes beginning with /api/tasks
router.get("/", verifyAccessToken, getTasks);
router.get("/:taskId", verifyAccessToken, getTask);
router.post("/", verifyAccessToken, postTask);
router.put("/:taskId", verifyAccessToken, putTask);
router.delete("/:taskId", verifyAccessToken, deleteTask);
router.post("/:taskId/attachments", verifyAccessToken, upload.array("files", 200), uploadAttachments);
router.delete("/:taskId/attachments/:attachmentId", verifyAccessToken, deleteAttachment);

module.exports = router;

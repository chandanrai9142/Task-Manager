const express = require("express");
const router = express.Router();
const { getProfile, updateProfile, changePassword } = require("../controllers/profileControllers");
const { verifyAccessToken } = require("../middlewares.js");

// Routes beginning with /api/profile
router.get("/", verifyAccessToken, getProfile);
router.put("/", verifyAccessToken, updateProfile);
router.put("/password", verifyAccessToken, changePassword);

module.exports = router;

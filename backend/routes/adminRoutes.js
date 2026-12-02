const express = require("express");
const router = express.Router();
const { getOverview } = require("../controllers/adminControllers");
const { verifyAccessToken, requireAdmin } = require("../middlewares.js");

router.get("/overview", verifyAccessToken, requireAdmin, getOverview);

module.exports = router;

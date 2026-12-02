const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
require("dotenv").config();
const authRoutes = require("./routes/authRoutes");
const taskRoutes = require("./routes/taskRoutes");
const profileRoutes = require("./routes/profileRoutes");
const adminRoutes = require("./routes/adminRoutes");

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet());
app.use(express.json({ limit: "1mb" }));
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:3000,http://127.0.0.1:3000").split(",").map(origin => origin.trim());
const corsMiddleware = cors({
  origin: (origin, callback) => {
    const isLocalOrigin = origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    if (!origin || allowedOrigins.includes(origin) || (process.env.NODE_ENV !== "production" && isLocalOrigin)) return callback(null, true);
    return callback(new Error("Origin is not allowed"));
  },
});
app.use((req, res, next) => {
  const origin = req.get("origin");
  const currentOrigin = `${req.protocol}://${req.get("host")}`;
  if (!origin || origin === currentOrigin) return next();
  return corsMiddleware(req, res, next);
});
const uploadsDir = path.resolve(__dirname, "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });
app.use("/uploads", express.static(uploadsDir));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { status: false, msg: "Too many authentication attempts. Try again later." },
});

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/admin", adminRoutes);
app.get("/api/health", (_req, res) => res.status(200).json({ status: true, service: "task-manager" }));
app.use("/api", (_req, res) => res.status(404).json({ status: false, msg: "API route not found" }));

const frontendBuildDir = path.resolve(__dirname, "../frontend/build");
const frontendIndexPath = path.join(frontendBuildDir, "index.html");
if (fs.existsSync(frontendIndexPath)) {
  app.use(express.static(frontendBuildDir));
  app.get("*", (req, res) => res.sendFile(frontendIndexPath));
}

app.use((err, _req, res, _next) => {
  console.error("Request failed:", err.message);
  const status = err.code === "LIMIT_FILE_SIZE" ? 413 : (err.code === "LIMIT_FILE_COUNT" ? 400 : 500);
  const msg = err.code === "LIMIT_FILE_SIZE" ? "File is too large. Maximum size is 10 MB." : (err.code === "LIMIT_FILE_COUNT" ? "Folder contains too many files. Maximum is 200." : (err.message === "This file type is not supported" ? err.message : "Something went wrong on the server"));
  res.status(status).json({ status: false, msg });
});

const mongoUrl = process.env.MONGODB_URL?.trim();
const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET?.trim();
const port = process.env.PORT || 5000;

if (!mongoUrl || mongoUrl === "your-mongodb-url") {
  console.error("Backend cannot start: add MONGODB_URL to backend/.env");
  process.exit(1);
}

if (!accessTokenSecret) {
  console.error("Backend cannot start: add ACCESS_TOKEN_SECRET to backend/.env");
  process.exit(1);
}

mongoose.connect(mongoUrl)
  .then(() => {
    console.log("MongoDB connected...");
    app.listen(port, () => {
      console.log(`Backend is running on port ${port}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });

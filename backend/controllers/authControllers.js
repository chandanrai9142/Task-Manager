const User = require("../models/User");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const { createAccessToken } = require("../utils/token");
const { validateEmail, validateStrongPassword } = require("../utils/validation");

const configuredAdminEmail = () => process.env.ADMIN_EMAIL?.trim().toLowerCase();

const publicUser = (user) => {
  const data = user.toObject ? user.toObject() : { ...user };
  delete data.password;
  delete data.passwordResetTokenHash;
  delete data.passwordResetExpires;
  return data;
};

const resetCodeHash = (code) => crypto.createHash("sha256").update(code).digest("hex");

const smtpConfigured = () => Boolean(
  process.env.SMTP_HOST?.trim() &&
  process.env.SMTP_USER?.trim() &&
  process.env.SMTP_PASSWORD?.trim()
);

const sendResetCode = async (user, code) => {
  if (!smtpConfigured()) return false;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST.trim(),
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE).toLowerCase() === "true",
    auth: {
      user: process.env.SMTP_USER.trim(),
      pass: process.env.SMTP_PASSWORD,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM?.trim() || process.env.SMTP_USER.trim(),
    to: user.email,
    subject: "Your Task Manager password reset code",
    text: `Hello ${user.name},\n\nYour password reset code is ${code}. It expires in 15 minutes and can only be used once.\n\nIf you did not request this, you can ignore this email.`,
    html: `<p>Hello ${user.name},</p><p>Your password reset code is:</p><p style="font-size:24px;font-weight:700;letter-spacing:6px">${code}</p><p>This code expires in 15 minutes and can only be used once.</p><p>If you did not request this, you can ignore this email.</p>`,
  });
  return true;
};

const syncAdminRole = async (user) => {
  const adminEmail = configuredAdminEmail();
  if (adminEmail && user.email === adminEmail && user.role !== "admin") {
    user.role = "admin";
    await user.save();
  }
  return user;
};

exports.signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ status: false, msg: "Please fill all the fields" });
    }

    const cleanName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    if (cleanName.length < 2) return res.status(400).json({ status: false, msg: "Name must be at least 2 characters" });
    if (!validateEmail(normalizedEmail)) return res.status(400).json({ status: false, msg: "Invalid email" });
    if (!validateStrongPassword(password)) return res.status(400).json({ status: false, msg: "Password must be 8+ characters with uppercase, lowercase, and a number" });

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) return res.status(400).json({ status: false, msg: "This email is already registered" });

    const hashedPassword = await bcrypt.hash(password, 12);
    const role = configuredAdminEmail() === normalizedEmail ? "admin" : "user";
    await User.create({ name: cleanName, email: normalizedEmail, password: hashedPassword, role });
    res.status(201).json({ status: true, msg: "Account created successfully. You can login now." });
  }
  catch (err) {
    console.error("Signup failed:", err.message);
    return res.status(500).json({ status: false, msg: "Unable to create account right now" });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return res.status(400).json({ status: false, msg: "Please enter email and password" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(401).json({ status: false, msg: "Invalid email or password" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ status: false, msg: "Invalid email or password" });

    await syncAdminRole(user);
    const token = createAccessToken({ id: user._id });
    res.status(200).json({ token, user: publicUser(user), status: true, msg: "Login successful" });
  }
  catch (err) {
    console.error("Login failed:", err.message);
    return res.status(500).json({ status: false, msg: "Unable to login right now" });
  }
};

exports.requestPasswordReset = async (req, res) => {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const genericMessage = "If an account exists with this email, a reset code has been sent.";

    if (!validateEmail(email)) return res.status(200).json({ status: true, msg: genericMessage });

    const user = await User.findOne({ email });
    if (!user) return res.status(200).json({ status: true, msg: genericMessage });

    const code = crypto.randomInt(100000, 1000000).toString();
    user.passwordResetTokenHash = resetCodeHash(code);
    user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    try {
      const emailSent = await sendResetCode(user, code);
      const response = { status: true, msg: genericMessage };
      if (!emailSent && process.env.NODE_ENV !== "production") response.devResetCode = code;
      return res.status(200).json(response);
    }
    catch (emailError) {
      user.passwordResetTokenHash = undefined;
      user.passwordResetExpires = undefined;
      await user.save();
      console.error("Password reset email failed:", emailError.message);
      return res.status(503).json({ status: false, msg: "Password reset email is unavailable right now. Please try again later." });
    }
  }
  catch (err) {
    console.error("Password reset request failed:", err.message);
    return res.status(500).json({ status: false, msg: "Unable to start password reset right now" });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { email, code, password } = req.body;
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!validateEmail(normalizedEmail) || !/^\d{6}$/.test(String(code || ""))) {
      return res.status(400).json({ status: false, msg: "Enter a valid email and 6-digit reset code" });
    }
    if (!validateStrongPassword(password)) {
      return res.status(400).json({ status: false, msg: "Password must be 8+ characters with uppercase, lowercase, and a number" });
    }

    const user = await User.findOne({ email: normalizedEmail }).select("+passwordResetTokenHash +passwordResetExpires");
    const codeHash = resetCodeHash(String(code));
    const codeMatches = user?.passwordResetTokenHash && crypto.timingSafeEqual(
      Buffer.from(user.passwordResetTokenHash),
      Buffer.from(codeHash)
    );
    if (!user || !codeMatches || !user.passwordResetExpires || user.passwordResetExpires.getTime() < Date.now()) {
      return res.status(400).json({ status: false, msg: "This reset code is invalid or expired" });
    }

    user.password = await bcrypt.hash(password, 12);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    return res.status(200).json({ status: true, msg: "Password reset successfully. You can login now." });
  }
  catch (err) {
    console.error("Password reset failed:", err.message);
    return res.status(500).json({ status: false, msg: "Unable to reset password right now" });
  }
};

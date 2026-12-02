const User = require("../models/User");
const bcrypt = require("bcrypt");
const { validateEmail, validateStrongPassword } = require("../utils/validation");

const publicUser = (user) => {
  const data = user.toObject ? user.toObject() : { ...user };
  delete data.password;
  return data;
};

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ status: false, msg: "Profile not found" });
    res.status(200).json({ user, status: true, msg: "Profile found successfully" });
  }
  catch (err) {
    console.error("Profile read failed:", err.message);
    return res.status(500).json({ status: false, msg: "Unable to load profile right now" });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, email, currentPassword } = req.body;
    if (typeof currentPassword !== "string" || !currentPassword) return res.status(400).json({ status: false, msg: "Current password is required" });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ status: false, msg: "Profile not found" });
    if (!(await bcrypt.compare(currentPassword, user.password))) return res.status(401).json({ status: false, msg: "Current password is incorrect" });

    if (typeof name === "string") {
      const cleanName = name.trim();
      if (cleanName.length < 2) return res.status(400).json({ status: false, msg: "Name must be at least 2 characters" });
      user.name = cleanName;
    }

    if (typeof email === "string") {
      const normalizedEmail = email.trim().toLowerCase();
      if (!validateEmail(normalizedEmail)) return res.status(400).json({ status: false, msg: "Invalid email" });
      const emailInUse = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
      if (emailInUse) return res.status(409).json({ status: false, msg: "This email is already in use" });
      user.email = normalizedEmail;
    }

    await user.save();
    res.status(200).json({ user: publicUser(user), status: true, msg: "Profile updated successfully" });
  }
  catch (err) {
    console.error("Profile update failed:", err.message);
    return res.status(500).json({ status: false, msg: "Unable to update profile right now" });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    if (typeof currentPassword !== "string" || typeof newPassword !== "string") return res.status(400).json({ status: false, msg: "Current and new passwords are required" });
    if (confirmPassword !== undefined && newPassword !== confirmPassword) return res.status(400).json({ status: false, msg: "New passwords do not match" });
    if (!validateStrongPassword(newPassword)) return res.status(400).json({ status: false, msg: "Password must be 8+ characters with uppercase, lowercase, and a number" });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ status: false, msg: "Profile not found" });
    if (!(await bcrypt.compare(currentPassword, user.password))) return res.status(401).json({ status: false, msg: "Current password is incorrect" });
    if (await bcrypt.compare(newPassword, user.password)) return res.status(400).json({ status: false, msg: "New password must be different" });

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();
    res.status(200).json({ status: true, msg: "Password changed successfully. Please login again." });
  }
  catch (err) {
    console.error("Password change failed:", err.message);
    return res.status(500).json({ status: false, msg: "Unable to change password right now" });
  }
};

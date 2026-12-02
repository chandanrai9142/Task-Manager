const User = require("../models/User");
const bcrypt = require("bcrypt");
const { createAccessToken } = require("../utils/token");
const { validateEmail, validateStrongPassword } = require("../utils/validation");

const configuredAdminEmail = () => process.env.ADMIN_EMAIL?.trim().toLowerCase();

const publicUser = (user) => {
  const data = user.toObject ? user.toObject() : { ...user };
  delete data.password;
  return data;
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

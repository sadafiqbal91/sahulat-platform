const bcrypt = require("bcryptjs");
const User = require("../models/User");
const ProviderProfile = require("../models/ProviderProfile");
const signToken = require("../utils/token");

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function register(req, res, next) {
  try {
    const { name, email, password, role, phone, area, category, bio } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ success: false, message: "Name is required" });
    }
    if (!email || typeof email !== "string" || !validateEmail(email.trim())) {
      return res.status(400).json({ success: false, message: "A valid email is required" });
    }
    if (!password || typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters" });
    }
    if (role === "admin") {
      return res.status(403).json({ success: false, message: "Admin registration is not allowed here" });
    }
    if (!["customer", "provider"].includes(role)) {
      return res.status(400).json({ success: false, message: "Role must be customer or provider" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ success: false, message: "Email is already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role,
      phone,
      area,
    });

    if (role === "provider") {
      const validCategories = ["home", "health", "tutoring", "bills"];
      await ProviderProfile.create({
        user: user._id,
        category: validCategories.includes(category) ? category : "home",
        bio,
        area,
        verificationStatus: "pending",
      });
    }

    const token = signToken(user);
    return res.status(201).json({ success: true, token, user });
  } catch (error) {
    next(error);
  }
}

async function registerAdmin(req, res, next) {
  try {
    const { name, email, password, inviteCode, phone, area } = req.body;

    if (!inviteCode || inviteCode !== process.env.ADMIN_INVITE_CODE) {
      return res.status(403).json({ success: false, message: "Invalid admin invite code" });
    }
    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ success: false, message: "Name is required" });
    }
    if (!email || typeof email !== "string" || !validateEmail(email.trim())) {
      return res.status(400).json({ success: false, message: "A valid email is required" });
    }
    if (!password || typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ success: false, message: "Email is already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "admin",
      phone,
      area,
    });

    const token = signToken(user);
    return res.status(201).json({ success: true, token, user });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }
    if (!user.isActive) {
      return res.status(403).json({ success: false, message: "Account is inactive" });
    }

    const token = signToken(user);
    return res.json({ success: true, token, user });
  } catch (error) {
    next(error);
  }
}

async function getMe(req, res, next) {
  try {
    const response = { user: req.user };
    if (req.user.role === "provider") {
      response.providerProfile = await ProviderProfile.findOne({ user: req.user._id });
    }
    return res.json({ success: true, ...response });
  } catch (error) {
    next(error);
  }
}

module.exports = { register, registerAdmin, login, getMe };

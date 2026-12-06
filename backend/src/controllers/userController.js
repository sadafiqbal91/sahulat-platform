const User = require("../models/User");

async function listUsers(req, res, next) {
  try {
    const users = await User.find().select("-password");
    return res.json({ success: true, users });
  } catch (error) {
    next(error);
  }
}

async function getUserById(req, res, next) {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    return res.json({ success: true, user });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    next(error);
  }
}

module.exports = { listUsers, getUserById };

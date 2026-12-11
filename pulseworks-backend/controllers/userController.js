const mongoose = require("mongoose");
const User = require("../models/User");
const { hashPassword, isStrongPassword } = require("../security/passwords");

const getErrorStatus = (error) => {
  if (error.name === "ValidationError") {
    return 400;
  }

  if (error.code === 11000) {
    return 409;
  }

  return 500;
};

const toPublicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
});

const getUsers = async (req, res) => {
  try {
    const filter =
      req.query.includeInactive === "true" ? {} : { isActive: true };
    const users = await User.find(filter)
      .select("name email role isActive createdAt")
      .sort({ name: 1 })
      .lean();

    return res.status(200).json(users);
  } catch (error) {
    console.error("[Users] Unable to list users:", error);
    return res.status(500).json({ message: "Unable to load users" });
  }
};

const createUser = async (req, res) => {
  const { name, email, password } = req.body || {};
  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.trim().length > 100 ||
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    !isStrongPassword(password)
  ) {
    return res.status(400).json({
      message:
        "Enter a name, valid email, and a password with at least 8 characters, uppercase and lowercase letters, and a number (maximum 72 bytes)",
    });
  }

  try {
    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash: await hashPassword(password),
      role: "user",
    });

    return res.status(201).json({ user: toPublicUser(user) });
  } catch (error) {
    console.error("[Users] Unable to create user:", error);
    return res
      .status(getErrorStatus(error))
      .json({ message: error.code === 11000 ? "Email is already in use" : "Unable to create user" });
  }
};

const setUserActive = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid user id" });
  }

  const { isActive } = req.body || {};
  if (typeof isActive !== "boolean") {
    return res.status(400).json({ message: "isActive must be a boolean" });
  }

  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role !== "user") {
      return res.status(403).json({ message: "Administrator accounts cannot be changed here" });
    }

    user.isActive = isActive;
    if (!isActive) {
      user.tokenVersion += 1;
    }
    await user.save();

    return res.status(200).json({ user: toPublicUser(user) });
  } catch (error) {
    console.error("[Users] Unable to update user status:", error);
    return res.status(500).json({ message: "Unable to update user status" });
  }
};

const resetUserPassword = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid user id" });
  }

  const { password } = req.body || {};
  if (!isStrongPassword(password)) {
    return res.status(400).json({
      message:
        "Password must have at least 8 characters, uppercase and lowercase letters, and a number (maximum 72 bytes)",
    });
  }

  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role !== "user") {
      return res.status(403).json({ message: "Administrator passwords cannot be reset here" });
    }

    user.passwordHash = await hashPassword(password);
    user.tokenVersion += 1;
    await user.save();

    return res.status(200).json({ message: "Password reset successfully" });
  } catch (error) {
    console.error("[Users] Unable to reset password:", error);
    return res.status(500).json({ message: "Unable to reset password" });
  }
};

module.exports = { createUser, getUsers, resetUserPassword, setUserActive };

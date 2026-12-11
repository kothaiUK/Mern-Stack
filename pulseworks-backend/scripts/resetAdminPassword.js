const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const mongoose = require("mongoose");
const User = require("../models/User");
const { hashPassword, isStrongPassword } = require("../security/passwords");
const prompt = require("./passwordPrompt");

const resetAdminPassword = async () => {
  const email = (await prompt("Admin email: ")).trim().toLowerCase();
  const password = await prompt("New admin password (hidden): ", true);
  const confirmation = await prompt("Confirm new admin password (hidden): ", true);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid email address.");
  }

  if (!isStrongPassword(password)) {
    throw new Error(
      "Password must be at least 8 characters, include uppercase and lowercase letters and a number, and be no more than 72 bytes."
    );
  }

  if (password !== confirmation) {
    throw new Error("Passwords do not match.");
  }

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required.");
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: process.env.MONGODB_DB || "pulseworks",
  });

  const admin = await User.findOne({ email, role: "admin" });
  if (!admin) {
    throw new Error("No administrator account with that email exists.");
  }

  admin.passwordHash = await hashPassword(password);
  admin.tokenVersion += 1;
  await admin.save();

  console.log("Administrator password reset. Existing sessions have been revoked.");
};

resetAdminPassword()
  .catch((error) => {
    console.error("[Admin password reset]", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });

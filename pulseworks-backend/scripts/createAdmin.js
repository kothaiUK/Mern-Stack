const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const mongoose = require("mongoose");
const User = require("../models/User");
const { hashPassword, isStrongPassword } = require("../security/passwords");

const prompt = (label, hidden = false) =>
  new Promise((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY || typeof input.setRawMode !== "function") {
      reject(new Error("Run this command in an interactive terminal."));
      return;
    }

    let value = "";
    const finish = (error) => {
      input.removeListener("data", onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write("\n");
      if (error) {
        reject(error);
      } else {
        resolve(value);
      }
    };

    const onData = (buffer) => {
      for (const character of buffer.toString("utf8")) {
        if (character === "\u0003") {
          finish(new Error("Admin setup cancelled."));
          return;
        }

        if (character === "\r" || character === "\n") {
          finish();
          return;
        }

        if (character === "\u007f" || character === "\b") {
          value = Array.from(value).slice(0, -1).join("");
          if (!hidden) {
            process.stdout.write("\b \b");
          }
          continue;
        }

        if (character >= " ") {
          value += character;
          if (!hidden) {
            process.stdout.write(character);
          }
        }
      }
    };

    process.stdout.write(label);
    input.setRawMode(true);
    input.resume();
    input.on("data", onData);
  });

const createAdmin = async () => {
  const name = (await prompt("Admin name: ")).trim();
  const email = (await prompt("Admin email: ")).trim().toLowerCase();
  const password = await prompt("Admin password (hidden): ", true);

  if (!name || name.length > 100) {
    throw new Error("Enter a name between 1 and 100 characters.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid email address.");
  }

  if (!isStrongPassword(password)) {
    throw new Error(
      "Password must be at least 8 characters, include uppercase and lowercase letters and a number, and be no more than 72 bytes."
    );
  }

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required.");
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: process.env.MONGODB_DB || "pulseworks",
  });

  if (await User.exists({ email })) {
    throw new Error("An account with that email already exists.");
  }

  await User.create({
    name,
    email,
    passwordHash: await hashPassword(password),
    role: "admin",
  });

  console.log("Bootstrap administrator created. No public sign-up route is enabled.");
};

createAdmin()
  .catch((error) => {
    console.error("[Auth setup]", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });

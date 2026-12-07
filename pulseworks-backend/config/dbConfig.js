
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error("MONGODB_URI is required to connect to MongoDB Atlas.");
    }

    await mongoose.connect(uri, {
      dbName: process.env.MONGODB_DB || "pulseworks",
    });
    console.log("[MongoDB] Connected successfully.");
    console.log(`[MongoDB] Database: ${mongoose.connection.name}`);
  } catch (error) {
    console.error("[MongoDB] Connection failed.");
    console.error(error.message);
    process.exit(1);
  }
};

module.exports = connectDB;

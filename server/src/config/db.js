require("node:dns/promises").setServers(["1.1.1.1", "8.8.8.8"]);
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    console.log("Attempting MongoDB connection...");
    await mongoose.connect(
      process.env.MONGODB_URI || "mongodb://localhost:27017/chatapp",
      {
        serverSelectionTimeoutMS: 30000,
        connectTimeoutMS: 30000,
        family: 4,
      },
    );
    console.log("MongoDB connected");
  } catch (err) {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  }
};

module.exports = connectDB;

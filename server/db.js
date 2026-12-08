const mongoose = require("mongoose");

let connection;

async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) return;
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set.");

  if (!connection || mongoose.connection.readyState === 0) {
    connection = mongoose.connect(process.env.MONGODB_URI).catch((error) => {
      connection = null;
      throw error;
    });
  }

  await connection;
}

module.exports = connectToDatabase;

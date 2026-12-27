const mongoose = require('mongoose');

async function connectDB(mongoUri) {
  mongoose.set('strictQuery', true);
  const connection = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });
  return connection;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

function getDbStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}

module.exports = { connectDB, disconnectDB, getDbStatus };

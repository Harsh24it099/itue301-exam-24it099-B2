require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');

// Register event listeners once on startup
require('./listeners/reminderListener');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`MediSlot backend running on port ${PORT}`);
  });
};

startServer();

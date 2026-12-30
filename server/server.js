import dotenv from 'dotenv';
dotenv.config();

import { createServer } from 'node:http';
import app from './app.js';
import { connectDB } from './config/db.js';
import { attachLiveChat } from './socket/liveChat.js';

const PORT = process.env.PORT || 5000;
const httpServer = createServer(app);
attachLiveChat(httpServer);

const startServer = async () => {
  try {
    await connectDB();
    httpServer.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

startServer();
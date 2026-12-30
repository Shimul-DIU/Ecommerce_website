import express from "express";
import rateLimit from "express-rate-limit";
import { sendSupportMessage } from "../controller/supportController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import ChatMessage from "../model/chatMessage.js";

const supportRouter = express.Router();

const supportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: "Too many messages. Please try again after 15 minutes.",
});

supportRouter.post("/", supportLimiter, sendSupportMessage);
supportRouter.get("/chat/messages", authMiddleware, async (req, res) => {
  try {
    const messages = await ChatMessage.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return res.json({ messages: messages.reverse() });
  } catch (error) {
    console.error("Load customer chat error:", error);
    return res.status(500).json({ message: "Could not load chat messages." });
  }
});

export default supportRouter;

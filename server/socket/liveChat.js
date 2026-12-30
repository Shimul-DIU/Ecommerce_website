import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { Server } from "socket.io";
import Admin from "../model/adminModel.js";
import ChatMessage from "../model/chatMessage.js";
import Users from "../model/userModel.js";

const userRoom = (userId) => `user:${userId}`;
const adminRoom = "admins";
const messageLimit = 2000;

const getSocketIdentity = async (token) => {
  try {
    const payload = jwt.verify(token, process.env.ADMIN_JWT_SECRET);
    if (payload.tokenType !== "access") return null;

    const admin = await Admin.findOne({ _id: payload.id, isActive: true })
      .select("email")
      .lean();
    return admin
      ? { id: String(admin._id), name: admin.email, role: "admin" }
      : null;
  } catch {
    const payload = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    const user = await Users.findOne({
      _id: payload.id,
      isBlocked: false,
    })
      .select("fullname")
      .lean();
    return user
      ? { id: String(user._id), name: user.fullname, role: "user" }
      : null;
  }
};

export const attachLiveChat = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: ["http://localhost:5173", process.env.CLIENT_URL].filter(Boolean),
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const { token } = socket.handshake.auth || {};
      if (typeof token !== "string" || !token) {
        return next(new Error("Authentication required"));
      }

      const identity = await getSocketIdentity(token);
      if (!identity) return next(new Error("Authentication failed"));

      socket.data.identity = identity;
      return next();
    } catch (error) {
      if (error.name !== "JsonWebTokenError" && error.name !== "TokenExpiredError") {
        console.error("Live chat authentication error:", error);
      }
      return next(new Error("Authentication failed"));
    }
  });

  io.on("connection", (socket) => {
    const identity = socket.data.identity;
    socket.join(identity.role === "admin" ? adminRoom : userRoom(identity.id));
    socket.data.messageWindowStartedAt = Date.now();
    socket.data.messageCount = 0;

    socket.on("chat:send", async (payload, acknowledge) => {
      const reply = typeof acknowledge === "function" ? acknowledge : () => {};
      try {
        const now = Date.now();
        if (now - socket.data.messageWindowStartedAt >= 10000) {
          socket.data.messageWindowStartedAt = now;
          socket.data.messageCount = 0;
        }
        socket.data.messageCount += 1;
        if (socket.data.messageCount > 20) {
          return reply({ error: "Please wait before sending more messages." });
        }

        const text = typeof payload?.text === "string" ? payload.text.trim() : "";
        if (!text || text.length > messageLimit) {
          return reply({ error: "Messages must be between 1 and 2000 characters." });
        }

        let recipientId = identity.id;
        if (identity.role === "admin") {
          recipientId = payload?.userId;
          if (!mongoose.isValidObjectId(recipientId)) {
            return reply({ error: "Select a valid customer conversation." });
          }
          const customerExists = await Users.exists({
            _id: recipientId,
            isBlocked: false,
          });
          if (!customerExists) {
            return reply({ error: "This customer is not available." });
          }
        }

        const message = await ChatMessage.create({
          userId: recipientId,
          senderId: identity.id,
          senderRole: identity.role,
          senderName: identity.name,
          text,
        });

        const serializedMessage = {
          _id: String(message._id),
          userId: String(message.userId),
          senderId: String(message.senderId),
          senderRole: message.senderRole,
          senderName: message.senderName,
          text: message.text,
          createdAt: message.createdAt,
        };

        io.to(userRoom(recipientId))
          .to(adminRoom)
          .emit("chat:message", serializedMessage);
        return reply({ message: serializedMessage });
      } catch (error) {
        console.error("Live chat send error:", error);
        return reply({ error: "Message could not be sent. Please try again." });
      }
    });
  });

  return io;
};

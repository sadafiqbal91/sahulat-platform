const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const clientOrigins = require("../config/clientOrigins");
const User = require("../models/User");

let io;

function attachSocketServer(httpServer) {
  if (io) return io;

  io = new Server(httpServer, {
    cors: {
      origin: clientOrigins,
      methods: ["GET", "POST"],
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      if (typeof token !== "string" || !token.trim()) {
        return next(new Error("Authentication required"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!decoded || typeof decoded !== "object" || !decoded.id) {
        return next(new Error("Invalid authentication token"));
      }

      const user = await User.findById(decoded.id).select("role isActive");
      if (!user || !user.isActive) {
        return next(new Error("User is inactive or no longer exists"));
      }

      socket.user = { id: String(user._id), role: user.role };
      return next();
    } catch (error) {
      return next(new Error("Socket authentication failed"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.user.id}`);
    if (socket.user.role === "admin") {
      socket.join("role:admin");
    }
  });

  return io;
}

function getIO() {
  if (!io) {
    throw new Error("Socket.IO has not been attached to the HTTP server");
  }
  return io;
}

module.exports = { attachSocketServer, getIO };

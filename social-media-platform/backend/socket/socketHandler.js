import { Server } from 'socket.io';
import Message from '../models/Message.js';
import Notification from '../models/Notification.js';

let io;

const userSockets = new Map(); // userId -> socketId

export const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    // User joins with their userId
    socket.on('user_connected', (userId) => {
      userSockets.set(userId, socket.id);
      console.log(`User ${userId} connected with socket ${socket.id}`);
      
      // Broadcast user is online
      io.emit('user_online', userId);
    });

    // Send message
    socket.on('send_message', async (data) => {
      try {
        const { senderId, receiverId, content } = data;

        // Save message to database
        const message = await Message.create({
          sender: senderId,
          receiver: receiverId,
          content
        });

        const populatedMessage = await Message.findById(message._id)
          .populate('sender', 'username avatar')
          .populate('receiver', 'username avatar');

        // Send to receiver if online
        const receiverSocketId = userSockets.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('receive_message', populatedMessage);
        }

        // Send back to sender
        socket.emit('message_sent', populatedMessage);

        // Create notification
        await Notification.create({
          recipient: receiverId,
          sender: senderId,
          type: 'mention'
        });

        // Send notification if receiver is online
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('new_notification', {
            type: 'message',
            from: senderId
          });
        }
      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Mark messages as read
    socket.on('mark_messages_read', async (data) => {
      try {
        const { userId, senderId } = data;
        
        await Message.updateMany(
          { sender: senderId, receiver: userId, read: false },
          { read: true }
        );

        const senderSocketId = userSockets.get(senderId);
        if (senderSocketId) {
          io.to(senderSocketId).emit('messages_read', { userId, senderId });
        }
      } catch (error) {
        console.error('Error marking messages as read:', error);
      }
    });

    // Typing indicator
    socket.on('typing', (data) => {
      const { receiverId, isTyping } = data;
      const receiverSocketId = userSockets.get(receiverId);
      
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('user_typing', {
          userId: socket.userId,
          isTyping
        });
      }
    });

    // User disconnects
    socket.on('disconnect', () => {
      let disconnectedUserId;
      
      for (const [userId, socketId] of userSockets.entries()) {
        if (socketId === socket.id) {
          disconnectedUserId = userId;
          userSockets.delete(userId);
          break;
        }
      }

      if (disconnectedUserId) {
        console.log(`User ${disconnectedUserId} disconnected`);
        io.emit('user_offline', disconnectedUserId);
      }
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error('Socket error:', error);
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

export const sendRealtimeNotification = (recipientId, notification) => {
  if (!io) return;
  
  const recipientSocketId = userSockets.get(recipientId);
  if (recipientSocketId) {
    io.to(recipientSocketId).emit('new_notification', notification);
  }
};

const jwt = require('jsonwebtoken');
const Message = require('../models/chat.mode');
const Community = require('../models/community.model');
const CommunityMembership = require('../models/communityMembership.model');

const chatSockets = (io) => {
  io.on('connection', (socket) => {
    const token = socket.handshake.auth?.token;
    let verifiedUserId = null;

    try {
      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECREAT);
        verifiedUserId = (decoded.id || decoded._id)?.toString();
      }
    } catch (err) {
      console.error('Socket auth failed:', err.message);
    }

    socket.on('joinRoom', ({ userId }) => {
      if (!verifiedUserId || userId !== verifiedUserId) {
        return console.error('❌ Unauthorized joinRoom attempt blocked');
      }
      socket.join(userId);
      console.log(`👤 User ${userId} joined their private room.`);
    });

    socket.on('community:join-room', async ({ communityId, userId }) => {
      try {
        if (!communityId) return;
        const community = await Community.findById(communityId).select('privacy isDeleted');
        if (!community || community.isDeleted) return;

        if (community.privacy === 'private') {
          if (!userId) return;
          const membership = await CommunityMembership.findOne({
            community: communityId,
            user: userId,
            status: 'accepted',
          });
          if (!membership) return;
        }

        socket.join(`community:${communityId}`);
      } catch (err) {
        console.error('Socket community:join-room error:', err.message);
      }
    });

    socket.on('community:leave-room', ({ communityId }) => {
      if (communityId) {
        socket.leave(`community:${communityId}`);
      }
    });

    // Community Group Chat room (strictly accepted members only)
    socket.on('community:chat:join', async ({ communityId }) => {
      try {
        if (!communityId || !verifiedUserId) return;
        const community = await Community.findById(communityId).select('isDeleted chatEnabled');
        if (!community || community.isDeleted || !community.chatEnabled) return;

        const membership = await CommunityMembership.findOne({
          community: communityId,
          user: verifiedUserId,
          status: 'accepted',
        });
        if (!membership) return;

        socket.join(`community-chat:${communityId}`);
        socket.data.communityChatId = communityId;
        socket.to(`community-chat:${communityId}`).emit('community:member:online', {
          communityId,
          userId: verifiedUserId,
        });
      } catch (err) {
        console.error('Socket community:chat:join error:', err.message);
      }
    });

    socket.on('community:chat:leave', ({ communityId }) => {
      if (communityId) {
        socket.leave(`community-chat:${communityId}`);
        if (verifiedUserId) {
          socket.to(`community-chat:${communityId}`).emit('community:member:offline', {
            communityId,
            userId: verifiedUserId,
          });
        }
      }
    });

    socket.on('community:typing:start', ({ communityId, username }) => {
      if (communityId && verifiedUserId) {
        socket.to(`community-chat:${communityId}`).emit('community:typing', {
          communityId,
          userId: verifiedUserId,
          username,
          isTyping: true,
        });
      }
    });

    socket.on('community:typing:stop', ({ communityId }) => {
      if (communityId && verifiedUserId) {
        socket.to(`community-chat:${communityId}`).emit('community:typing', {
          communityId,
          userId: verifiedUserId,
          isTyping: false,
        });
      }
    });

  
    socket.on('send_message', async (data) => {
      try {
        const { senderId, receiverId, message } = data;

        if (!senderId || !receiverId || !message) {
          return console.error("❌ Invalid message data received");
        }
        if (!verifiedUserId || senderId !== verifiedUserId) {
          return console.error("❌ Unauthorized send_message blocked");
        }

        const newMessage = new Message({ senderId, receiverId, message });
        const savedMessage = await newMessage.save();

        io.to(receiverId).emit('receive_message', savedMessage);
        io.to(senderId).emit('receive_message', savedMessage);
      } catch (err) {
        console.error("🔥 Socket Send Message Error:", err.message);
      }
    });

    socket.on('disconnect', () => {
      console.log('🔌 User disconnected:', socket.id);
    });
  });
};

module.exports = chatSockets;
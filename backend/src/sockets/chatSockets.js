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

<<<<<<< HEAD
=======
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

  
>>>>>>> 428727c (added community feature)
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
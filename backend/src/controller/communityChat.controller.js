const mongoose = require('mongoose');
const cloudinary = require('../config/cloudinary');
const CommunityMessage = require('../models/communityMessage.model');
const CommunityMembership = require('../models/communityMembership.model');
const User = require('../models/user.model');
const { createAndEmitNotification } = require('../utils/notificationHelper');

const populateMessage = (query) =>
  query
    .populate('sender', 'username firstname lastname')
    .populate('pinnedBy', 'username')
    .populate({
      path: 'replyTo',
      select: 'content sender messageType deletedAt',
      populate: { path: 'sender', select: 'username firstname lastname' },
    });

exports.getMessages = async (req, res) => {
  try {
    if (!req.community.chatEnabled) {
      return res.status(403).json({ success: false, message: 'Community chat is currently disabled' });
    }

    const { before, limit = 30 } = req.query;
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 30));

    const query = { community: req.community._id, deletedAt: null };
    if (before && mongoose.Types.ObjectId.isValid(before)) {
      const beforeMsg = await CommunityMessage.findById(before).select('createdAt').lean();
      if (beforeMsg) {
        query.createdAt = { $lt: beforeMsg.createdAt };
      }
    }

    const messages = await populateMessage(
      CommunityMessage.find(query).sort({ createdAt: -1 }).limit(limitNum)
    ).lean();

    const ordered = messages.reverse();
    return res.status(200).json({
      success: true,
      messages: ordered,
      hasMore: messages.length === limitNum,
    });
  } catch (error) {
    console.error('getMessages error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load messages' });
  }
};

exports.getPinnedMessages = async (req, res) => {
  try {
    const pinned = await populateMessage(
      CommunityMessage.find({
        community: req.community._id,
        pinned: true,
        deletedAt: null,
      }).sort({ updatedAt: -1 })
    ).lean();

    return res.status(200).json({ success: true, pinnedMessages: pinned });
  } catch (error) {
    console.error('getPinnedMessages error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load pinned messages' });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    if (!req.community.chatEnabled) {
      return res.status(403).json({ success: false, message: 'Community chat is currently disabled' });
    }

    const { content = '', replyTo = null } = req.body;
    const files = req.files || [];

    if (!content.trim() && files.length === 0) {
      return res.status(400).json({ success: false, message: 'Message cannot be empty' });
    }

    if (replyTo && !mongoose.Types.ObjectId.isValid(replyTo)) {
      return res.status(400).json({ success: false, message: 'Invalid replyTo message ID' });
    }

    const attachments = [];
    for (const file of files) {
      const result = await cloudinary.uploader.upload(file.path, {
        folder: 'linkup/community-chat',
        resource_type: 'image',
      });
      attachments.push(result.secure_url);
    }

    const message = await CommunityMessage.create({
      community: req.community._id,
      sender: req.user._id,
      content: content.trim(),
      messageType: attachments.length > 0 ? 'image' : 'text',
      attachments,
      replyTo: replyTo || null,
    });

    const populated = await populateMessage(CommunityMessage.findById(message._id)).lean();

    const io = req.app.get('io');
    if (io) {
      io.to(`community-chat:${req.community._id}`).emit('community:message:new', populated);
    }

    // Handle @username mentions & reply notifications (without duplicating)
    const notifiedUserIds = new Set([req.user._id.toString()]);

    if (replyTo) {
      const parentMsg = await CommunityMessage.findById(replyTo).select('sender').lean();
      if (parentMsg && !notifiedUserIds.has(parentMsg.sender.toString())) {
        notifiedUserIds.add(parentMsg.sender.toString());
        await createAndEmitNotification(io, {
          recipient: parentMsg.sender,
          sender: req.user._id,
          type: 'community_reply',
          community: req.community._id,
          message: `@${req.user.username} replied to your message in ${req.community.name}`,
          link: `/mainlayout/communities/${req.community.slug}`,
        });
      }
    }

    const mentionMatches = content.match(/@([a-zA-Z0-9_.-]+)/g) || [];
    if (mentionMatches.length > 0) {
      const usernames = [...new Set(mentionMatches.map((m) => m.slice(1).toLowerCase()))];
      const mentionedUsers = await User.find({ username: { $in: usernames } }).select('_id').lean();
      if (mentionedUsers.length > 0) {
        const memberDocs = await CommunityMembership.find({
          community: req.community._id,
          user: { $in: mentionedUsers.map((u) => u._id) },
          status: 'accepted',
        })
          .select('user')
          .lean();

        await Promise.all(
          memberDocs.map((m) => {
            if (notifiedUserIds.has(m.user.toString())) return null;
            notifiedUserIds.add(m.user.toString());
            return createAndEmitNotification(io, {
              recipient: m.user,
              sender: req.user._id,
              type: 'community_mention',
              community: req.community._id,
              message: `@${req.user.username} mentioned you in ${req.community.name} chat`,
              link: `/mainlayout/communities/${req.community.slug}`,
            });
          })
        );
      }
    }

    return res.status(201).json({ success: true, message: populated });
  } catch (error) {
    console.error('sendMessage error:', error);
    return res.status(500).json({ success: false, message: 'Failed to send message' });
  }
};

exports.editMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Message content cannot be empty' });
    }

    const msg = await CommunityMessage.findOne({
      _id: messageId,
      community: req.community._id,
      deletedAt: null,
    });

    if (!msg) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    if (msg.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the sender can edit this message' });
    }

    msg.content = content.trim();
    msg.editedAt = new Date();
    await msg.save();

    const populated = await populateMessage(CommunityMessage.findById(msg._id)).lean();

    const io = req.app.get('io');
    if (io) {
      io.to(`community-chat:${req.community._id}`).emit('community:message:updated', populated);
    }

    return res.status(200).json({ success: true, message: populated });
  } catch (error) {
    console.error('editMessage error:', error);
    return res.status(500).json({ success: false, message: 'Failed to edit message' });
  }
};

exports.deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const msg = await CommunityMessage.findOne({
      _id: messageId,
      community: req.community._id,
      deletedAt: null,
    });

    if (!msg) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    const isSender = msg.sender.toString() === req.user._id.toString();
    const isModerator = ['owner', 'admin', 'moderator'].includes(req.membership.role);

    if (!isSender && !isModerator) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this message' });
    }

    msg.deletedAt = new Date();
    msg.deletedBy = req.user._id;
    msg.pinned = false;
    await msg.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`community-chat:${req.community._id}`).emit('community:message:deleted', {
        messageId: msg._id,
        communityId: req.community._id,
      });
    }

    return res.status(200).json({ success: true, messageId: msg._id });
  } catch (error) {
    console.error('deleteMessage error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete message' });
  }
};

exports.toggleReaction = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { emoji } = req.body;

    if (!emoji || typeof emoji !== 'string') {
      return res.status(400).json({ success: false, message: 'Emoji is required' });
    }

    const msg = await CommunityMessage.findOne({
      _id: messageId,
      community: req.community._id,
      deletedAt: null,
    });

    if (!msg) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    const userIdStr = req.user._id.toString();
    const existingIdx = msg.reactions.findIndex(
      (r) => r.user.toString() === userIdStr && r.emoji === emoji
    );

    if (existingIdx > -1) {
      msg.reactions.splice(existingIdx, 1);
    } else {
      msg.reactions.push({ user: req.user._id, emoji });
    }

    await msg.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`community-chat:${req.community._id}`).emit('community:message:reaction', {
        messageId: msg._id,
        reactions: msg.reactions,
      });
    }

    return res.status(200).json({ success: true, reactions: msg.reactions });
  } catch (error) {
    console.error('toggleReaction error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update reaction' });
  }
};

exports.togglePinMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const msg = await CommunityMessage.findOne({
      _id: messageId,
      community: req.community._id,
      deletedAt: null,
    });

    if (!msg) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    msg.pinned = !msg.pinned;
    msg.pinnedBy = msg.pinned ? req.user._id : null;
    await msg.save();

    const populated = await populateMessage(CommunityMessage.findById(msg._id)).lean();

    const io = req.app.get('io');
    if (io) {
      io.to(`community-chat:${req.community._id}`).emit('community:message:pinned', populated);
    }

    return res.status(200).json({ success: true, message: populated });
  } catch (error) {
    console.error('togglePinMessage error:', error);
    return res.status(500).json({ success: false, message: 'Failed to pin/unpin message' });
  }
};

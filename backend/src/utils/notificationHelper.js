const Notification = require('../models/notification.model');

const createAndEmitNotification = async (io, { recipient, sender, type, community, message, link }) => {
  try {
    if (!recipient || (sender && recipient.toString() === sender.toString())) {
      return null;
    }

    const notification = await Notification.create({
      recipient,
      sender: sender || null,
      type,
      community: community || null,
      message,
      link: link || '',
    });

    const populated = await Notification.findById(notification._id)
      .populate('sender', 'username firstname lastname')
      .populate('community', 'name slug profileImage');

    if (io) {
      io.to(recipient.toString()).emit('notification:new', populated);
    }

    return populated;
  } catch (error) {
    console.error('Notification helper error:', error.message);
    return null;
  }
};

module.exports = { createAndEmitNotification };

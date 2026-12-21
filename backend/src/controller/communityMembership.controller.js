const Community = require('../models/community.model');
const CommunityMembership = require('../models/communityMembership.model');
const { ROLE_HIERARCHY } = require('../middleware/community.middleware');
const { createAndEmitNotification } = require('../utils/notificationHelper');

exports.requestToJoin = async (req, res) => {
  try {
    const community = req.community;
    const existing = req.membership;

    if (existing) {
      if (existing.status === 'accepted') {
        return res.status(400).json({ success: false, message: 'You are already a member of this community' });
      }
      if (existing.status === 'pending') {
        return res.status(400).json({ success: false, message: 'Join request is already pending' });
      }
      if (existing.status === 'banned') {
        return res.status(403).json({ success: false, message: 'You are banned from this community' });
      }
      // Rejected users may request again
      existing.status = 'pending';
      existing.requestedAt = new Date();
      await existing.save();
    } else {
      await CommunityMembership.create({
        community: community._id,
        user: req.user._id,
        role: 'member',
        status: 'pending',
        requestedAt: new Date(),
      });
    }

    const io = req.app.get('io');
    const admins = await CommunityMembership.find({
      community: community._id,
      status: 'accepted',
      role: { $in: ['owner', 'admin'] },
    }).select('user');

    await Promise.all(
      admins.map((admin) =>
        createAndEmitNotification(io, {
          recipient: admin.user,
          sender: req.user._id,
          type: 'community_join_request',
          community: community._id,
          message: `@${req.user.username} requested to join ${community.name}`,
          link: `/mainlayout/communities/${community.slug}`,
        })
      )
    );

    if (io) {
      io.to(`community:${community._id}`).emit('community:join-request', {
        communityId: community._id,
        userId: req.user._id,
        username: req.user.username,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Join request sent successfully',
      status: 'pending',
    });
  } catch (error) {
    console.error('requestToJoin error:', error);
    return res.status(500).json({ success: false, message: 'Failed to send join request' });
  }
};

exports.cancelJoinRequest = async (req, res) => {
  try {
    const existing = req.membership;
    if (!existing || existing.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'No pending join request found' });
    }

    await CommunityMembership.deleteOne({ _id: existing._id });

    return res.status(200).json({
      success: true,
      message: 'Join request cancelled',
    });
  } catch (error) {
    console.error('cancelJoinRequest error:', error);
    return res.status(500).json({ success: false, message: 'Failed to cancel join request' });
  }
};

exports.leaveCommunity = async (req, res) => {
  try {
    const existing = req.membership;
    if (!existing || existing.status !== 'accepted') {
      return res.status(400).json({ success: false, message: 'You are not a member of this community' });
    }

    if (existing.role === 'owner') {
      return res.status(400).json({
        success: false,
        message: 'Owners cannot leave the community. Transfer ownership or delete the community first.',
      });
    }

    await CommunityMembership.deleteOne({ _id: existing._id });
    await Community.findByIdAndUpdate(req.community._id, { $inc: { memberCount: -1 } });

    return res.status(200).json({
      success: true,
      message: 'You have left the community',
    });
  } catch (error) {
    console.error('leaveCommunity error:', error);
    return res.status(500).json({ success: false, message: 'Failed to leave community' });
  }
};

exports.getPendingRequests = async (req, res) => {
  try {
    const { search = '', page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const requests = await CommunityMembership.find({
      community: req.community._id,
      status: 'pending',
    })
      .populate('user', 'username firstname lastname email')
      .sort({ requestedAt: -1 })
      .lean();

    const filtered = search.trim()
      ? requests.filter((r) => {
          const q = search.trim().toLowerCase();
          const u = r.user;
          return (
            u?.username?.toLowerCase().includes(q) ||
            u?.firstname?.toLowerCase().includes(q) ||
            u?.lastname?.toLowerCase().includes(q)
          );
        })
      : requests;

    const paginated = filtered.slice(skip, skip + limitNum);

    return res.status(200).json({
      success: true,
      requests: paginated,
      pagination: {
        total: filtered.length,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(filtered.length / limitNum),
      },
    });
  } catch (error) {
    console.error('getPendingRequests error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch join requests' });
  }
};

exports.handleJoinRequest = async (req, res) => {
  try {
    const { userId } = req.params;
    const { action } = req.body; // 'accept' or 'reject'

    if (!['accept', 'reject'].includes(action)) {
      return res.status(400).json({ success: false, message: 'Action must be accept or reject' });
    }

    if (userId.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot approve or reject your own request' });
    }

    const membership = await CommunityMembership.findOne({
      community: req.community._id,
      user: userId,
      status: 'pending',
    });

    if (!membership) {
      return res.status(404).json({ success: false, message: 'Pending request not found' });
    }

    const io = req.app.get('io');

    if (action === 'accept') {
      membership.status = 'accepted';
      membership.joinedAt = new Date();
      await membership.save();
      await Community.findByIdAndUpdate(req.community._id, { $inc: { memberCount: 1 } });

      await createAndEmitNotification(io, {
        recipient: userId,
        sender: req.user._id,
        type: 'community_request_accepted',
        community: req.community._id,
        message: `Your request to join ${req.community.name} was accepted!`,
        link: `/mainlayout/communities/${req.community.slug}`,
      });

      if (io) {
        io.to(`community:${req.community._id}`).emit('community:member-joined', {
          communityId: req.community._id,
          userId,
        });
      }

      return res.status(200).json({ success: true, message: 'Member request accepted' });
    } else {
      membership.status = 'rejected';
      await membership.save();

      await createAndEmitNotification(io, {
        recipient: userId,
        sender: req.user._id,
        type: 'community_request_rejected',
        community: req.community._id,
        message: `Your request to join ${req.community.name} was declined.`,
        link: `/mainlayout/communities`,
      });

      return res.status(200).json({ success: true, message: 'Member request rejected' });
    }
  } catch (error) {
    console.error('handleJoinRequest error:', error);
    return res.status(500).json({ success: false, message: 'Failed to process join request' });
  }
};

exports.getMembers = async (req, res) => {
  try {
    if (req.community.privacy === 'private' && (!req.membership || req.membership.status !== 'accepted')) {
      return res.status(403).json({
        success: false,
        message: 'Only accepted members can view members of a private community',
      });
    }

    const { page = 1, limit = 20, role = '' } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const query = { community: req.community._id, status: 'accepted' };
    if (role && ['owner', 'admin', 'moderator', 'member'].includes(role)) {
      query.role = role;
    }

    const [members, total] = await Promise.all([
      CommunityMembership.find(query)
        .populate('user', 'username firstname lastname')
        .sort({ joinedAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      CommunityMembership.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      members,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('getMembers error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch members' });
  }
};

exports.removeMember = async (req, res) => {
  try {
    const { userId } = req.params;
    const target = await CommunityMembership.findOne({
      community: req.community._id,
      user: userId,
      status: 'accepted',
    });

    if (!target) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    if (target.role === 'owner') {
      return res.status(403).json({ success: false, message: 'Cannot remove the community owner' });
    }

    if (ROLE_HIERARCHY[req.membership.role] <= ROLE_HIERARCHY[target.role]) {
      return res.status(403).json({ success: false, message: 'Insufficient permissions to remove this member' });
    }

    await CommunityMembership.deleteOne({ _id: target._id });
    await Community.findByIdAndUpdate(req.community._id, { $inc: { memberCount: -1 } });

    const io = req.app.get('io');
    await createAndEmitNotification(io, {
      recipient: userId,
      sender: req.user._id,
      type: 'community_member_removed',
      community: req.community._id,
      message: `You were removed from ${req.community.name}`,
      link: `/mainlayout/communities`,
    });

    return res.status(200).json({ success: true, message: 'Member removed successfully' });
  } catch (error) {
    console.error('removeMember error:', error);
    return res.status(500).json({ success: false, message: 'Failed to remove member' });
  }
};

exports.updateMemberRole = async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!['admin', 'moderator', 'member'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }

    const target = await CommunityMembership.findOne({
      community: req.community._id,
      user: userId,
      status: 'accepted',
    });

    if (!target) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    if (target.role === 'owner') {
      return res.status(403).json({ success: false, message: 'Cannot change the owner role' });
    }

    if (ROLE_HIERARCHY[req.membership.role] <= ROLE_HIERARCHY[target.role]) {
      return res.status(403).json({ success: false, message: 'Insufficient permissions to modify this member' });
    }

    if (role === 'admin' && req.membership.role !== 'owner') {
      return res.status(403).json({ success: false, message: 'Only the owner can promote a member to admin' });
    }

    target.role = role;
    await target.save();

    const io = req.app.get('io');
    await createAndEmitNotification(io, {
      recipient: userId,
      sender: req.user._id,
      type: 'community_role_updated',
      community: req.community._id,
      message: `Your role in ${req.community.name} was updated to ${role}`,
      link: `/mainlayout/communities/${req.community.slug}`,
    });

    return res.status(200).json({ success: true, message: `Member role updated to ${role}`, role });
  } catch (error) {
    console.error('updateMemberRole error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update member role' });
  }
};

exports.banMember = async (req, res) => {
  try {
    const { userId } = req.params;
    const target = await CommunityMembership.findOne({
      community: req.community._id,
      user: userId,
    });

    if (!target) {
      return res.status(404).json({ success: false, message: 'User membership not found' });
    }

    if (target.role === 'owner') {
      return res.status(403).json({ success: false, message: 'Cannot ban the community owner' });
    }

    if (ROLE_HIERARCHY[req.membership.role] <= ROLE_HIERARCHY[target.role]) {
      return res.status(403).json({ success: false, message: 'Insufficient permissions to ban this member' });
    }

    const wasAccepted = target.status === 'accepted';
    target.status = 'banned';
    target.role = 'member';
    await target.save();

    if (wasAccepted) {
      await Community.findByIdAndUpdate(req.community._id, { $inc: { memberCount: -1 } });
    }

    const io = req.app.get('io');
    await createAndEmitNotification(io, {
      recipient: userId,
      sender: req.user._id,
      type: 'community_member_banned',
      community: req.community._id,
      message: `You have been banned from ${req.community.name}`,
      link: `/mainlayout/communities`,
    });

    return res.status(200).json({ success: true, message: 'Member banned successfully' });
  } catch (error) {
    console.error('banMember error:', error);
    return res.status(500).json({ success: false, message: 'Failed to ban member' });
  }
};

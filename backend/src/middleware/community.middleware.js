const mongoose = require('mongoose');
const Community = require('../models/community.model');
const CommunityMembership = require('../models/communityMembership.model');

const ROLE_HIERARCHY = {
  owner: 4,
  admin: 3,
  moderator: 2,
  member: 1,
};

const loadCommunity = async (req, res, next) => {
  try {
    const { communityId } = req.params;
    let community;

    if (mongoose.Types.ObjectId.isValid(communityId)) {
      community = await Community.findOne({ _id: communityId, isDeleted: false });
    }
    if (!community) {
      community = await Community.findOne({ slug: communityId, isDeleted: false });
    }

    if (!community) {
      return res.status(404).json({ success: false, message: 'Community not found' });
    }

    req.community = community;

    if (req.user) {
      const membership = await CommunityMembership.findOne({
        community: community._id,
        user: req.user._id,
      });
      req.membership = membership;
    }

    next();
  } catch (error) {
    console.error('loadCommunity error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load community' });
  }
};

const requireAcceptedMember = (req, res, next) => {
  if (!req.membership || req.membership.status !== 'accepted') {
    return res.status(403).json({
      success: false,
      message: 'You must be an accepted member of this community to perform this action',
    });
  }
  next();
};

const requireCommunityRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.membership || req.membership.status !== 'accepted') {
      return res.status(403).json({
        success: false,
        message: 'You must be an accepted member of this community',
      });
    }

    if (!allowedRoles.includes(req.membership.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action',
      });
    }

    next();
  };
};

module.exports = {
  ROLE_HIERARCHY,
  loadCommunity,
  requireAcceptedMember,
  requireCommunityRole,
};

const mongoose = require('mongoose');

const communityMembershipSchema = new mongoose.Schema(
  {
    community: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Community',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['owner', 'admin', 'moderator', 'member'],
      default: 'member',
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'banned'],
      default: 'pending',
    },
    requestedAt: {
      type: Date,
      default: Date.now,
    },
    joinedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

communityMembershipSchema.index({ community: 1, user: 1 }, { unique: true });
communityMembershipSchema.index({ community: 1, status: 1, role: 1 });
communityMembershipSchema.index({ user: 1, status: 1 });

const CommunityMembership = mongoose.model('CommunityMembership', communityMembershipSchema);
module.exports = CommunityMembership;

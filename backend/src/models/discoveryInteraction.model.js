const mongoose = require('mongoose');

const discoveryInteractionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Posts',
      required: true,
    },
    interactionType: {
      type: String,
      enum: ['viewed', 'clicked', 'liked', 'saved', 'shared', 'commented'],
      required: true,
    },
  },
  { timestamps: true }
);

discoveryInteractionSchema.index({ userId: 1, createdAt: -1 });
discoveryInteractionSchema.index({ postId: 1, interactionType: 1 });

const DiscoveryInteraction = mongoose.model('DiscoveryInteraction', discoveryInteractionSchema);
module.exports = DiscoveryInteraction;

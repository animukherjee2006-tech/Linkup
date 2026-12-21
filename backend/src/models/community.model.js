const mongoose = require('mongoose');

const COMMUNITY_CATEGORIES = [
  'Technology',
  'Programming',
  'Education',
  'Gaming',
  'Science',
  'Business',
  'Entertainment',
  'Sports',
  'Art & Design',
  'Lifestyle',
  'Other',
];

const communitySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Community name is required'],
      trim: true,
      minlength: [3, 'Community name must be at least 3 characters'],
      maxlength: [80, 'Community name cannot exceed 80 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Community slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'],
      minlength: [3, 'Slug must be at least 3 characters'],
      maxlength: [60, 'Slug cannot exceed 60 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    profileImage: {
      type: String,
      default: '',
    },
    coverImage: {
      type: String,
      default: '',
    },
    category: {
      type: String,
      enum: COMMUNITY_CATEGORIES,
      required: [true, 'Category is required'],
      default: 'Other',
    },
    privacy: {
      type: String,
      enum: ['public', 'private'],
      default: 'public',
    },
    rules: [
      {
        title: { type: String, trim: true, maxlength: 120 },
        description: { type: String, trim: true, maxlength: 500 },
      },
    ],
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    memberCount: {
      type: Number,
      default: 1,
      min: 0,
    },
    postCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    chatEnabled: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

communitySchema.index({ category: 1, isDeleted: 1 });
communitySchema.index({ privacy: 1, isDeleted: 1 });
communitySchema.index({ memberCount: -1, createdAt: -1 });
communitySchema.index({ name: 'text', slug: 'text', description: 'text' });

const Community = mongoose.model('Community', communitySchema);
module.exports = Community;
module.exports.COMMUNITY_CATEGORIES = COMMUNITY_CATEGORIES;

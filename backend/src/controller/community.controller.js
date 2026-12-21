const mongoose = require('mongoose');
const cloudinary = require('../config/cloudinary');
const Community = require('../models/community.model');
const { COMMUNITY_CATEGORIES } = require('../models/community.model');
const CommunityMembership = require('../models/communityMembership.model');
const CommunityPost = require('../models/communityPost.model');
const { createAndEmitNotification } = require('../utils/notificationHelper');

const uploadImageToCloudinary = async (file, folder = 'linkup/communities') => {
  if (!file) return '';
  const result = await cloudinary.uploader.upload(file.path, {
    folder,
    resource_type: 'image',
  });
  return result.secure_url;
};

exports.createCommunity = async (req, res) => {
  try {
    const { name, slug, description, category, privacy, rules } = req.body;

    if (!name || !slug || !description) {
      return res.status(400).json({
        success: false,
        message: 'Name, slug, and description are required',
      });
    }

    const normalizedSlug = slug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (normalizedSlug.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Slug must be at least 3 valid characters (letters, numbers, hyphens)',
      });
    }

    const existingSlug = await Community.findOne({ slug: normalizedSlug });
    if (existingSlug) {
      return res.status(409).json({
        success: false,
        message: 'A community with this slug already exists',
      });
    }

    if (category && !COMMUNITY_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid community category',
      });
    }

    let parsedRules = [];
    if (rules) {
      try {
        parsedRules = typeof rules === 'string' ? JSON.parse(rules) : rules;
        if (!Array.isArray(parsedRules)) parsedRules = [];
      } catch {
        parsedRules = [];
      }
    }

    let profileImage = '';
    let coverImage = '';

    if (req.files?.profileImage?.[0]) {
      profileImage = await uploadImageToCloudinary(req.files.profileImage[0]);
    }
    if (req.files?.coverImage?.[0]) {
      coverImage = await uploadImageToCloudinary(req.files.coverImage[0]);
    }

    const community = await Community.create({
      name: name.trim(),
      slug: normalizedSlug,
      description: description.trim(),
      category: category || 'Other',
      privacy: privacy === 'private' ? 'private' : 'public',
      rules: parsedRules,
      profileImage,
      coverImage,
      owner: req.user._id,
      memberCount: 1,
      postCount: 0,
    });

    await CommunityMembership.create({
      community: community._id,
      user: req.user._id,
      role: 'owner',
      status: 'accepted',
      joinedAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: 'Community created successfully',
      community,
    });
  } catch (error) {
    console.error('createCommunity error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to create community',
    });
  }
};

exports.exploreCommunities = async (req, res) => {
  try {
    const {
      search = '',
      category = '',
      privacy = '',
      sort = 'popular',
      page = 1,
      limit = 12,
    } = req.query;

    const query = { isDeleted: false };

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ name: regex }, { slug: regex }, { description: regex }];
    }

    if (category && category !== 'All') {
      query.category = category;
    }

    if (privacy && ['public', 'private'].includes(privacy)) {
      query.privacy = privacy;
    }

    const sortOption =
      sort === 'newest'
        ? { createdAt: -1 }
        : { memberCount: -1, postCount: -1, createdAt: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(30, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [communities, total] = await Promise.all([
      Community.find(query)
        .populate('owner', 'username firstname lastname')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Community.countDocuments(query),
    ]);

    let membershipMap = {};
    if (req.user && communities.length > 0) {
      const communityIds = communities.map((c) => c._id);
      const memberships = await CommunityMembership.find({
        user: req.user._id,
        community: { $in: communityIds },
      }).lean();

      membershipMap = memberships.reduce((acc, m) => {
        acc[m.community.toString()] = { status: m.status, role: m.role };
        return acc;
      }, {});
    }

    const enriched = communities.map((c) => ({
      ...c,
      myMembership: membershipMap[c._id.toString()] || null,
    }));

    return res.status(200).json({
      success: true,
      communities: enriched,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('exploreCommunities error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch communities' });
  }
};

exports.getCommunityDetails = async (req, res) => {
  try {
    const community = await Community.findById(req.community._id)
      .populate('owner', 'username firstname lastname')
      .lean();

    const pendingRequestsCount =
      req.membership && ['owner', 'admin'].includes(req.membership.role)
        ? await CommunityMembership.countDocuments({
            community: community._id,
            status: 'pending',
          })
        : 0;

    return res.status(200).json({
      success: true,
      community,
      myMembership: req.membership
        ? {
            status: req.membership.status,
            role: req.membership.role,
            joinedAt: req.membership.joinedAt,
          }
        : null,
      pendingRequestsCount,
    });
  } catch (error) {
    console.error('getCommunityDetails error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch community details' });
  }
};

exports.updateCommunity = async (req, res) => {
  try {
    const { name, description, category, privacy, rules } = req.body;
    const community = req.community;

    if (name !== undefined) {
      if (name.trim().length < 3) {
        return res.status(400).json({ success: false, message: 'Name must be at least 3 characters' });
      }
      community.name = name.trim();
    }

    if (description !== undefined) {
      community.description = description.trim();
    }

    if (category !== undefined) {
      if (!COMMUNITY_CATEGORIES.includes(category)) {
        return res.status(400).json({ success: false, message: 'Invalid category' });
      }
      community.category = category;
    }

    if (privacy !== undefined && ['public', 'private'].includes(privacy)) {
      community.privacy = privacy;
    }

    if (rules !== undefined) {
      try {
        const parsedRules = typeof rules === 'string' ? JSON.parse(rules) : rules;
        if (Array.isArray(parsedRules)) {
          community.rules = parsedRules;
        }
      } catch {
        return res.status(400).json({ success: false, message: 'Invalid rules format' });
      }
    }

    if (req.files?.profileImage?.[0]) {
      community.profileImage = await uploadImageToCloudinary(req.files.profileImage[0]);
    }
    if (req.files?.coverImage?.[0]) {
      community.coverImage = await uploadImageToCloudinary(req.files.coverImage[0]);
    }

    await community.save();

    return res.status(200).json({
      success: true,
      message: 'Community updated successfully',
      community,
    });
  } catch (error) {
    console.error('updateCommunity error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update community' });
  }
};

exports.deleteCommunity = async (req, res) => {
  try {
    const community = req.community;
    community.isDeleted = true;
    await community.save();

    await CommunityPost.updateMany(
      { community: community._id },
      { $set: { isDeleted: true } }
    );

    return res.status(200).json({
      success: true,
      message: 'Community deleted successfully',
    });
  } catch (error) {
    console.error('deleteCommunity error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete community' });
  }
};

exports.transferOwnership = async (req, res) => {
  try {
    const { newOwnerId } = req.body;
    const community = req.community;

    if (!newOwnerId || !mongoose.Types.ObjectId.isValid(newOwnerId)) {
      return res.status(400).json({ success: false, message: 'Valid newOwnerId is required' });
    }

    if (newOwnerId.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You are already the owner' });
    }

    const targetMembership = await CommunityMembership.findOne({
      community: community._id,
      user: newOwnerId,
      status: 'accepted',
    });

    if (!targetMembership) {
      return res.status(404).json({
        success: false,
        message: 'Target user must be an accepted member of this community',
      });
    }

    targetMembership.role = 'owner';
    await targetMembership.save();

    req.membership.role = 'admin';
    await req.membership.save();

    community.owner = newOwnerId;
    await community.save();

    const io = req.app.get('io');
    await createAndEmitNotification(io, {
      recipient: newOwnerId,
      sender: req.user._id,
      type: 'community_role_updated',
      community: community._id,
      message: `You are now the owner of ${community.name}`,
      link: `/mainlayout/communities/${community.slug}`,
    });

    return res.status(200).json({
      success: true,
      message: 'Ownership transferred successfully',
    });
  } catch (error) {
    console.error('transferOwnership error:', error);
    return res.status(500).json({ success: false, message: 'Failed to transfer ownership' });
  }
};

exports.getMyCommunities = async (req, res) => {
  try {
    const memberships = await CommunityMembership.find({
      user: req.user._id,
      status: { $in: ['accepted', 'pending'] },
    })
      .populate({
        path: 'community',
        match: { isDeleted: false },
        populate: { path: 'owner', select: 'username firstname lastname' },
      })
      .sort({ updatedAt: -1 })
      .lean();

    const valid = memberships.filter((m) => m.community !== null);

    const owned = valid.filter((m) => m.status === 'accepted' && m.role === 'owner');
    const managed = valid.filter(
      (m) => m.status === 'accepted' && ['admin', 'moderator'].includes(m.role)
    );
    const joined = valid.filter((m) => m.status === 'accepted');
    const pending = valid.filter((m) => m.status === 'pending');

    return res.status(200).json({
      success: true,
      owned,
      managed,
      joined,
      pending,
    });
  } catch (error) {
    console.error('getMyCommunities error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch your communities' });
  }
};

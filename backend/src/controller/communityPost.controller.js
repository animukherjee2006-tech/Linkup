const cloudinary = require('../config/cloudinary');
const Community = require('../models/community.model');
const CommunityPost = require('../models/communityPost.model');

exports.createCommunityPost = async (req, res) => {
  try {
    const { content = '' } = req.body;
    const files = req.files || [];

    if (!content.trim() && files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Post must have text content or at least one image',
      });
    }

    const imageUrls = [];
    for (const file of files) {
      const result = await cloudinary.uploader.upload(file.path, {
        folder: 'linkup/community-posts',
        resource_type: 'image',
      });
      imageUrls.push(result.secure_url);
    }

    const post = await CommunityPost.create({
      community: req.community._id,
      author: req.user._id,
      content: content.trim(),
      images: imageUrls,
    });

    await Community.findByIdAndUpdate(req.community._id, { $inc: { postCount: 1 } });

    const populatedPost = await CommunityPost.findById(post._id)
      .populate('author', 'username firstname lastname')
      .populate('comments.user', 'username firstname lastname')
      .lean();

    const io = req.app.get('io');
    if (io) {
      io.to(`community:${req.community._id}`).emit('community:new-post', {
        communityId: req.community._id,
        post: populatedPost,
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Post published successfully',
      post: populatedPost,
    });
  } catch (error) {
    console.error('createCommunityPost error:', error);
    return res.status(500).json({ success: false, message: 'Failed to publish post' });
  }
};

exports.getCommunityPosts = async (req, res) => {
  try {
    if (
      req.community.privacy === 'private' &&
      (!req.membership || req.membership.status !== 'accepted')
    ) {
      return res.status(403).json({
        success: false,
        message: 'Only accepted members can view posts in a private community',
      });
    }

    const { sort = 'latest', page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(30, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const sortOption =
      sort === 'popular'
        ? { likesCount: -1, createdAt: -1 }
        : { createdAt: -1 };

    const query = { community: req.community._id, isDeleted: false };

    const [posts, total] = await Promise.all([
      CommunityPost.find(query)
        .populate('author', 'username firstname lastname')
        .populate('comments.user', 'username firstname lastname')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      CommunityPost.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      posts,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('getCommunityPosts error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch community posts' });
  }
};

exports.updateCommunityPost = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content } = req.body;

    const post = await CommunityPost.findOne({
      _id: postId,
      community: req.community._id,
      isDeleted: false,
    });

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the author can edit this post' });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Post content cannot be empty' });
    }

    post.content = content.trim();
    await post.save();

    const updated = await CommunityPost.findById(post._id)
      .populate('author', 'username firstname lastname')
      .populate('comments.user', 'username firstname lastname')
      .lean();

    return res.status(200).json({ success: true, post: updated });
  } catch (error) {
    console.error('updateCommunityPost error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update post' });
  }
};

exports.deleteCommunityPost = async (req, res) => {
  try {
    const { postId } = req.params;
    const post = await CommunityPost.findOne({
      _id: postId,
      community: req.community._id,
      isDeleted: false,
    });

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const isAuthor = post.author.toString() === req.user._id.toString();
    const isModerator =
      req.membership &&
      req.membership.status === 'accepted' &&
      ['owner', 'admin', 'moderator'].includes(req.membership.role);

    if (!isAuthor && !isModerator) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this post' });
    }

    post.isDeleted = true;
    await post.save();
    await Community.findByIdAndUpdate(req.community._id, { $inc: { postCount: -1 } });

    return res.status(200).json({ success: true, message: 'Post deleted successfully' });
  } catch (error) {
    console.error('deleteCommunityPost error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete post' });
  }
};

exports.toggleLikePost = async (req, res) => {
  try {
    const { postId } = req.params;
    if (
      req.community.privacy === 'private' &&
      (!req.membership || req.membership.status !== 'accepted')
    ) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const post = await CommunityPost.findOne({
      _id: postId,
      community: req.community._id,
      isDeleted: false,
    });

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const userIdStr = req.user._id.toString();
    const alreadyLiked = post.likes.some((id) => id.toString() === userIdStr);

    if (alreadyLiked) {
      post.likes = post.likes.filter((id) => id.toString() !== userIdStr);
    } else {
      post.likes.push(req.user._id);
    }
    post.likesCount = post.likes.length;
    await post.save();

    return res.status(200).json({
      success: true,
      liked: !alreadyLiked,
      likesCount: post.likesCount,
    });
  } catch (error) {
    console.error('toggleLikePost error:', error);
    return res.status(500).json({ success: false, message: 'Failed to toggle like' });
  }
};

exports.addCommentToPost = async (req, res) => {
  try {
    const { postId } = req.params;
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Comment text is required' });
    }

    const post = await CommunityPost.findOne({
      _id: postId,
      community: req.community._id,
      isDeleted: false,
    });

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    post.comments.push({
      user: req.user._id,
      text: text.trim(),
    });
    post.commentsCount = post.comments.length;
    await post.save();

    const updated = await CommunityPost.findById(post._id)
      .populate('comments.user', 'username firstname lastname')
      .lean();

    return res.status(201).json({
      success: true,
      comments: updated.comments,
      commentsCount: updated.commentsCount,
    });
  } catch (error) {
    console.error('addCommentToPost error:', error);
    return res.status(500).json({ success: false, message: 'Failed to add comment' });
  }
};

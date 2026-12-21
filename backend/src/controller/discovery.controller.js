const User = require('../models/user.model');
const Post = require('../models/post.model');
const Follow = require('../models/follow.model');
const Like = require('../models/like.model');
const Comment = require('../models/coments.model');
const { generateEmbedding } = require('../services/ai/embedding.service');
const { cosineSimilarity, calculateTrendingScore } = require('../utils/similarity');
const { getCache, setCache, deleteCache } = require('../services/cache/discoveryCache.service');

const SUGGESTED_INTERESTS = [
  'Web Development',
  'Artificial Intelligence',
  'Machine Learning',
  'Open Source',
  'Competitive Programming',
  'DSA',
  'Cybersecurity',
  'Cloud Computing',
  'Startups',
  'UI/UX',
  'React',
  'Node.js',
  'MongoDB',
];

exports.getInterests = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('interests skills').lean();
    return res.status(200).json({
      success: true,
      interests: user?.interests || [],
      skills: user?.skills || [],
      suggested: SUGGESTED_INTERESTS,
    });
  } catch (error) {
    console.error('getInterests error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load interests' });
  }
};

exports.updateInterests = async (req, res) => {
  try {
    const { interests, skills } = req.body;
    const cleanInterests = Array.isArray(interests)
      ? [...new Set(interests.map((i) => String(i).trim()).filter(Boolean))].slice(0, 20)
      : undefined;
    const cleanSkills = Array.isArray(skills)
      ? [...new Set(skills.map((s) => String(s).trim()).filter(Boolean))].slice(0, 20)
      : undefined;

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (cleanInterests !== undefined) user.interests = cleanInterests;
    if (cleanSkills !== undefined) user.skills = cleanSkills;

    const profileText = [...(user.interests || []), ...(user.skills || [])].join(', ');
    if (profileText) {
      const embedding = await generateEmbedding(profileText);
      if (embedding) {
        user.interestEmbedding = embedding;
        user.embeddingUpdatedAt = new Date();
      }
    }

    await user.save();
    await deleteCache(`discovery:recommended:${req.user._id}`);

    return res.status(200).json({
      success: true,
      interests: user.interests,
      skills: user.skills,
    });
  } catch (error) {
    console.error('updateInterests error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update interests' });
  }
};

exports.discoverPeople = async (req, res) => {
  try {
    const { page = 1, limit = 12, interest = '', search = '' } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(30, Math.max(1, parseInt(limit, 10) || 12));

    const followingDocs = await Follow.find({ follower: req.user._id }).select('following').lean();
    const excludeIds = [req.user._id, ...followingDocs.map((f) => f.following)];

    const query = { _id: { $nin: excludeIds } };
    if (interest.trim()) {
      query.interests = { $regex: new RegExp(interest.trim(), 'i') };
    }
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ username: regex }, { firstname: regex }, { lastname: regex }, { skills: regex }];
    }

    const candidates = await User.find(query)
      .select('username firstname lastname interests skills interestEmbedding createdAt')
      .limit(100)
      .lean();

    const currentUser = await User.findById(req.user._id)
      .select('interests skills interestEmbedding')
      .lean();
    const myInterests = new Set((currentUser?.interests || []).map((i) => i.toLowerCase()));
    const mySkills = new Set((currentUser?.skills || []).map((s) => s.toLowerCase()));

    const scored = candidates.map((u) => {
      const sharedInterests = (u.interests || []).filter((i) => myInterests.has(i.toLowerCase()));
      const sharedSkills = (u.skills || []).filter((s) => mySkills.has(s.toLowerCase()));
      const sim =
        currentUser?.interestEmbedding && u.interestEmbedding
          ? cosineSimilarity(currentUser.interestEmbedding, u.interestEmbedding)
          : 0;

      const score = sharedInterests.length * 3 + sharedSkills.length * 2 + sim * 5;

      let reason = 'Active developer on Linkup';
      if (sharedInterests.length > 0) {
        reason = `Recommended because you both are interested in ${sharedInterests.slice(0, 2).join(' & ')}`;
      } else if (sharedSkills.length > 0) {
        reason = `Shares skills in ${sharedSkills.slice(0, 2).join(' & ')}`;
      } else if (sim > 0.5) {
        reason = 'Similar profile & interests (AI match)';
      }

      const { interestEmbedding, ...safeUser } = u;
      return { ...safeUser, score, reason };
    });

    scored.sort((a, b) => b.score - a.score);
    const start = (pageNum - 1) * limitNum;
    const paginated = scored.slice(start, start + limitNum);

    return res.status(200).json({
      success: true,
      people: paginated,
      pagination: {
        total: scored.length,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(scored.length / limitNum),
      },
    });
  } catch (error) {
    console.error('discoverPeople error:', error);
    return res.status(500).json({ success: false, message: 'Failed to discover people' });
  }
};

exports.getTrendingPosts = async (req, res) => {
  try {
    const { page = 1, limit = 10, timeframe = 'week' } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(30, Math.max(1, parseInt(limit, 10) || 10));

    const cacheKey = `discovery:trending:${timeframe}:${pageNum}:${limitNum}`;
    const cached = await getCache(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const now = Date.now();
    const timeframeMs =
      timeframe === 'today'
        ? 24 * 60 * 60 * 1000
        : timeframe === 'month'
        ? 30 * 24 * 60 * 60 * 1000
        : 7 * 24 * 60 * 60 * 1000;

    const since = new Date(now - timeframeMs);

    const posts = await Post.find({ createdAt: { $gte: since } })
      .populate('username', 'username firstname lastname')
      .select('-embedding')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const postIds = posts.map((p) => p._id);
    const [likeCounts, commentCounts] = await Promise.all([
      Like.aggregate([
        { $match: { post: { $in: postIds } } },
        { $group: { _id: '$post', count: { $sum: 1 } } },
      ]),
      Comment.aggregate([
        { $match: { post: { $in: postIds } } },
        { $group: { _id: '$post', count: { $sum: 1 } } },
      ]),
    ]);

    const likeMap = Object.fromEntries(likeCounts.map((l) => [l._id.toString(), l.count]));
    const commentMap = Object.fromEntries(commentCounts.map((c) => [c._id.toString(), c.count]));

    const ranked = posts
      .map((p) => {
        const likesCount = likeMap[p._id.toString()] || 0;
        const commentsCount = commentMap[p._id.toString()] || 0;
        const ageInHours = (now - new Date(p.createdAt).getTime()) / (1000 * 60 * 60);
        const trendingScore = calculateTrendingScore({ likesCount, commentsCount, ageInHours });
        return { ...p, likesCount, commentsCount, trendingScore };
      })
      .sort((a, b) => b.trendingScore - a.trendingScore);

    const start = (pageNum - 1) * limitNum;
    const payload = {
      success: true,
      posts: ranked.slice(start, start + limitNum),
      pagination: {
        total: ranked.length,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(ranked.length / limitNum),
      },
    };

    await setCache(cacheKey, payload, 120);
    return res.status(200).json(payload);
  } catch (error) {
    console.error('getTrendingPosts error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load trending posts' });
  }
};

exports.getRecommendedPosts = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(30, Math.max(1, parseInt(limit, 10) || 10));

    const currentUser = await User.findById(req.user._id)
      .select('interests skills interestEmbedding')
      .lean();
    const followingDocs = await Follow.find({ follower: req.user._id }).select('following').lean();
    const followingSet = new Set(followingDocs.map((f) => f.following.toString()));

    const posts = await Post.find({ username: { $ne: req.user._id } })
      .populate('username', 'username firstname lastname')
      .sort({ createdAt: -1 })
      .limit(80)
      .lean();

    const keywords = [...(currentUser?.interests || []), ...(currentUser?.skills || [])].map((k) =>
      k.toLowerCase()
    );

    const ranked = posts
      .map((p) => {
        const captionLower = (p.caption || '').toLowerCase();
        const keywordHits = keywords.filter((k) => captionLower.includes(k)).length;
        const semSim =
          currentUser?.interestEmbedding && p.embedding
            ? cosineSimilarity(currentUser.interestEmbedding, p.embedding)
            : 0;
        const isFollowingAuthor = followingSet.has(p.username?._id?.toString()) ? 1 : 0;
        const ageHours = (Date.now() - new Date(p.createdAt).getTime()) / (1000 * 60 * 60);
        const recencyBoost = Math.max(0, 1 - ageHours / (24 * 14));

        const score = semSim * 5 + keywordHits * 2 + isFollowingAuthor * 1.5 + recencyBoost;
        const { embedding, ...safePost } = p;
        return { ...safePost, score };
      })
      .sort((a, b) => b.score - a.score);

    const start = (pageNum - 1) * limitNum;
    return res.status(200).json({
      success: true,
      posts: ranked.slice(start, start + limitNum),
      pagination: {
        total: ranked.length,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(ranked.length / limitNum),
      },
    });
  } catch (error) {
    console.error('getRecommendedPosts error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load recommendations' });
  }
};

exports.semanticSearchPosts = async (req, res) => {
  try {
    const { q = '', page = 1, limit = 10 } = req.query;
    const queryText = q.trim();
    if (!queryText) {
      return res.status(400).json({ success: false, message: 'Search query q is required' });
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(30, Math.max(1, parseInt(limit, 10) || 10));

    const queryEmbedding = await generateEmbedding(queryText);

    if (queryEmbedding) {
      const posts = await Post.find({ embedding: { $exists: true, $ne: [] } })
        .populate('username', 'username firstname lastname')
        .limit(150)
        .lean();

      const ranked = posts
        .map((p) => {
          const similarity = cosineSimilarity(queryEmbedding, p.embedding);
          const { embedding, ...safePost } = p;
          return { ...safePost, similarity };
        })
        .filter((p) => p.similarity > 0.25)
        .sort((a, b) => b.similarity - a.similarity);

      if (ranked.length > 0) {
        const start = (pageNum - 1) * limitNum;
        return res.status(200).json({
          success: true,
          mode: 'semantic',
          posts: ranked.slice(start, start + limitNum),
          pagination: {
            total: ranked.length,
            page: pageNum,
            limit: limitNum,
            totalPages: Math.ceil(ranked.length / limitNum),
          },
        });
      }
    }

    // Fallback to MongoDB regex search when AI embedding is unavailable
    const regex = new RegExp(queryText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const skip = (pageNum - 1) * limitNum;
    const [posts, total] = await Promise.all([
      Post.find({ caption: regex })
        .populate('username', 'username firstname lastname')
        .select('-embedding')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Post.countDocuments({ caption: regex }),
    ]);

    return res.status(200).json({
      success: true,
      mode: 'keyword_fallback',
      posts,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('semanticSearchPosts error:', error);
    return res.status(500).json({ success: false, message: 'Search failed' });
  }
};

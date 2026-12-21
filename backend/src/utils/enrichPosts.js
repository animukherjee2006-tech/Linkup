const Like = require('../models/like.model');
const Comment = require('../models/coments.model');
const SavedPost = require('../models/savedPost.model');
const Follow = require('../models/follow.model');

async function enrichPosts(postDocs, currentUserId) {
  if (!postDocs || postDocs.length === 0) return [];

  const postIds = postDocs.map((p) => p._id);
  const authorIds = [
    ...new Set(
      postDocs
        .map((p) => (p.username && p.username._id ? p.username._id : p.username))
        .filter(Boolean)
        .map((id) => id.toString())
    ),
  ];

  const [likeCounts, commentCounts, userLikes, userSaves, userFollows] = await Promise.all([
    Like.aggregate([
      { $match: { post: { $in: postIds } } },
      { $group: { _id: '$post', count: { $sum: 1 } } },
    ]),
    Comment.aggregate([
      { $match: { post: { $in: postIds } } },
      { $group: { _id: '$post', count: { $sum: 1 } } },
    ]),
    currentUserId
      ? Like.find({ user: currentUserId, post: { $in: postIds } }).select('post').lean()
      : [],
    currentUserId
      ? SavedPost.find({ user: currentUserId, post: { $in: postIds } }).select('post').lean()
      : [],
    currentUserId && authorIds.length > 0
      ? Follow.find({ follower: currentUserId, following: { $in: authorIds } })
          .select('following')
          .lean()
      : [],
  ]);

  const likeMap = new Map(likeCounts.map((l) => [l._id.toString(), l.count]));
  const commentMap = new Map(commentCounts.map((c) => [c._id.toString(), c.count]));
  const likedSet = new Set(userLikes.map((l) => l.post.toString()));
  const savedSet = new Set(userSaves.map((s) => s.post.toString()));
  const followingSet = new Set(userFollows.map((f) => f.following.toString()));

  return postDocs.map((doc) => {
    const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
    const idStr = obj._id.toString();
    const authorIdStr =
      obj.username && obj.username._id
        ? obj.username._id.toString()
        : obj.username
        ? obj.username.toString()
        : '';

    return {
      ...obj,
      likesCount: likeMap.get(idStr) || 0,
      commentsCount: commentMap.get(idStr) || 0,
      isLiked: likedSet.has(idStr),
      isSaved: savedSet.has(idStr),
      isFollowing: followingSet.has(authorIdStr),
    };
  });
}

module.exports = { enrichPosts };

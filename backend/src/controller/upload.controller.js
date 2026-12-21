const cloudinary = require('../config/cloudinary');
const posts = require('../models/post.model');
const User = require('../models/user.model');
const Like = require('../models/like.model');
const Comment = require('../models/coments.model');
const SavedPost = require('../models/savedPost.model');
const { enrichPosts } = require('../utils/enrichPosts');

const uploadfile = async (req, res) => {
    let result = null;

    try {
        const { caption } = req.body;
        const file = req.file;
        
        // 1. Get User ID from Middleware
        const userId = req.user?._id; 
        if (!userId) {
            return res.status(401).json({ message: "User not authenticated" });
        }

        // 2. Conditional Cloudinary Upload
        // If there's a file, upload it. If not, skip this block.
        if (file) {
            try {
                result = await cloudinary.uploader.upload(file.path, {
                    resource_type: "auto",
                    folder: "linkup_posts"
                });
            } catch (uploadErr) {
                return res.status(502).json({ message: "Cloudinary upload failed" });
            }
        }

        // 3. Match Schema Fields
        // If result exists, use its data. Otherwise, default to text post.
        const postData = {
            username: userId,
            caption: caption,
            mediaurl: result ? result.secure_url : null, // Null if text-only
            mediatype: result ? (result.resource_type === "video" ? "video" : "image") : "text",
        };

        // Add public_id only if a file was actually uploaded
        if (result) {
            postData.public_id = result.public_id;
        }

        const newPost = new posts(postData);
        await newPost.save();

        res.status(201).json({ success: true, newPost });

    } catch (error) {
        console.error("Save Error:", error);
        // Cleanup Cloudinary if DB fails and a file was uploaded
        if (result) await cloudinary.uploader.destroy(result.public_id);
        res.status(500).json({ message: error.message });
    }
};

const searchPosts = async (req, res) => {
    try {
        const { query } = req.query;

        if (!query) {
            return res.status(200).json({ posts: [] });
        }

        // 1. Find users first (to search by username string)
        const matchedUsers = await User.find({ // Use 'User' here
            username: { $regex: query, $options: 'i' }
        }).select('_id');

        const userIds = matchedUsers.map(u => u._id);

        // 2. Search posts
        const foundPosts = await posts.find({ // MUST match your import 'posts'
            $or: [
                { caption: { $regex: query, $options: 'i' } },
                { username: { $in: userIds } } // Match the User IDs we just found
            ]
        }).populate("username", "_id username profilePic");

        res.status(200).json({ posts: foundPosts });
    } catch (err) {
        console.error("SEARCH ERROR:", err); // This prints the EXACT error in your terminal
        res.status(500).json({ message: err.message });
    }
};
const seeposts = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
        const skip = (page - 1) * limit;

        const [rawPosts, total] = await Promise.all([
            posts
                .find()
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .populate("username", "username email firstname lastname avatar isverified"),
            posts.countDocuments(),
        ]);

        const enriched = await enrichPosts(rawPosts, req.user?._id);
        res.status(200).json({
            postss: enriched,
            page,
            hasMore: skip + rawPosts.length < total,
            total,
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: "An error occurred while fetching posts" });
    }
};

const getReels = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(30, Math.max(1, parseInt(req.query.limit, 10) || 10));
        const skip = (page - 1) * limit;

        const filter = { $or: [{ mediatype: 'video' }, { isReel: true }] };
        const [rawReels, total] = await Promise.all([
            posts
                .find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .populate("username", "username email firstname lastname avatar isverified"),
            posts.countDocuments(filter),
        ]);

        const enriched = await enrichPosts(rawReels, req.user?._id);
        res.status(200).json({
            reels: enriched,
            page,
            hasMore: skip + rawReels.length < total,
            total,
        });
    } catch (err) {
        console.error("REELS ERROR:", err);
        res.status(500).json({ message: "Failed to fetch reels" });
    }
};

const updatePost = async (req, res) => {
    try {
        const { postId } = req.params;
        const { caption } = req.body;
        const userId = req.user?._id;

        if (!userId) return res.status(401).json({ message: "Unauthorized" });

        const post = await posts.findById(postId);
        if (!post) return res.status(404).json({ message: "Post not found" });

        if (post.username.toString() !== userId.toString()) {
            return res.status(403).json({ message: "You can only edit your own posts" });
        }

        if (typeof caption !== 'string' || caption.length > 500) {
            return res.status(400).json({ message: "Caption must be a string up to 500 characters" });
        }

        post.caption = caption.trim();
        await post.save();

        const populated = await posts
            .findById(post._id)
            .populate("username", "username email firstname lastname avatar isverified");
        const [enriched] = await enrichPosts([populated], userId);

        res.status(200).json({ success: true, post: enriched });
    } catch (err) {
        console.error("UPDATE POST ERROR:", err);
        res.status(500).json({ message: "Failed to update post" });
    }
};

const deletePost = async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user?._id;

        if (!userId) return res.status(401).json({ message: "Unauthorized" });

        const post = await posts.findById(postId);
        if (!post) return res.status(404).json({ message: "Post not found" });

        if (post.username.toString() !== userId.toString()) {
            return res.status(403).json({ message: "You can only delete your own posts" });
        }

        await Promise.all([
            posts.deleteOne({ _id: postId }),
            Like.deleteMany({ post: postId }),
            Comment.deleteMany({ post: postId }),
            SavedPost.deleteMany({ post: postId }),
        ]);

        res.status(200).json({ success: true, message: "Post deleted" });
    } catch (err) {
        console.error("DELETE POST ERROR:", err);
        res.status(500).json({ message: "Failed to delete post" });
    }
};

const toggleSavePost = async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user?._id;
        if (!userId) return res.status(401).json({ message: "Unauthorized" });

        const existing = await SavedPost.findOne({ user: userId, post: postId });
        if (existing) {
            await SavedPost.deleteOne({ _id: existing._id });
            return res.status(200).json({ saved: false });
        }

        await SavedPost.create({ user: userId, post: postId });
        res.status(200).json({ saved: true });
    } catch (err) {
        console.error("TOGGLE SAVE ERROR:", err);
        res.status(500).json({ message: "Failed to toggle save" });
    }
};

const getSavedPosts = async (req, res) => {
    try {
        const userId = req.user?._id;
        if (!userId) return res.status(401).json({ message: "Unauthorized" });

        const savedDocs = await SavedPost.find({ user: userId })
            .sort({ createdAt: -1 })
            .populate({
                path: 'post',
                populate: {
                    path: 'username',
                    select: 'username email firstname lastname avatar isverified',
                },
            });

        const validPosts = savedDocs.map((s) => s.post).filter(Boolean);
        const enriched = await enrichPosts(validPosts, userId);

        res.status(200).json({ posts: enriched });
    } catch (err) {
        console.error("GET SAVED POSTS ERROR:", err);
        res.status(500).json({ message: "Failed to fetch saved posts" });
    }
};

const sharePost = async (req, res) => {
    try {
        const { postId } = req.params;
        const updated = await posts.findByIdAndUpdate(
            postId,
            { $inc: { shares: 1 } },
            { new: true }
        );
        if (!updated) return res.status(404).json({ message: "Post not found" });
        res.status(200).json({ success: true, shares: updated.shares });
    } catch (err) {
        res.status(500).json({ message: "Failed to share post" });
    }
};

module.exports = {
    uploadfile,
    seeposts,
    searchPosts,
    getReels,
    updatePost,
    deletePost,
    toggleSavePost,
    getSavedPosts,
    sharePost,
};
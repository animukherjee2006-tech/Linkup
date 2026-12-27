const user= require('../models/user.model')
const posts= require('../models/post.model')
const Follow= require('../models/follow.model')
const cloudinary = require('../config/cloudinary')
const { enrichPosts } = require('../utils/enrichPosts')
const seeprofile= async(req,res) =>{
    try{

        const userprofile= await user.findById(req.user._id).select('-password -__v')
        if(!userprofile){
            return res.status(404).json({message:"User not found"})
        }

        res.status(200).json({userprofile})
        }catch(err){
            res.status(500).json({message: err.message})
      
    }
}

const seeuserposts= async(req,res)=>{
    try{
        const rawPosts= await posts.find({username:req.user._id}).sort({createdAt:-1}).populate('username', 'username email firstname lastname avatar isverified')
        const userposts = await enrichPosts(rawPosts, req.user._id)
        res.status(200).json({userposts})
    }catch(err){
        res.status(500).json({message: err.message})
    }
}

const seeuserfollowers= async(req,res)=>{
    try{
        const followers = await Follow.find({following:req.user._id}).populate('follower','username fullname profilePicture')
        res.status(200).json({followers})
    }catch(err){
        res.status(500).json({message: err.message})
    }
}

const seeuserfollowing= async(req,res)=>{
    try{
        const following = await Follow.find({follower:req.user._id}).populate('following','username fullname profilePicture')
        res.status(200).json({following})
    }catch(err){
        res.status(500).json({message: err.message})
    }

}

const getAnyUserProfile = async (req, res) => {
    try {
        const { userId } = req.params;
        const userData = await user.findById(userId).select('-password -__v');
        if (!userData) {
            return res.status(404).json({ message: "User not found in database" });
        }

        const [rawPosts, followersCount, followingCount, followDoc] = await Promise.all([
            posts.find({ username: userId }).sort({ createdAt: -1 }).populate('username', 'username email firstname lastname avatar isverified'),
            Follow.countDocuments({ following: userId }),
            Follow.countDocuments({ follower: userId }),
            req.user?._id ? Follow.findOne({ follower: req.user._id, following: userId }).lean() : null,
        ]);

        const userPosts = await enrichPosts(rawPosts, req.user?._id);

        res.status(200).json({
            user: userData,
            userPosts,
            followersCount,
            followingCount,
            isFollowing: Boolean(followDoc),
        });
    } catch (err) {
        console.error("Backend Error:", err);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const updateProfile = async (req, res) => {
    try {
        const userId = req.user?._id;
        if (!userId) return res.status(401).json({ message: "Unauthorized" });

        const updates = {};
        const { firstname, lastname, bio, interests, skills } = req.body;
        if (typeof firstname === 'string' && firstname.trim()) updates.firstname = firstname.trim();
        if (typeof lastname === 'string' && lastname.trim()) updates.lastname = lastname.trim();
        if (typeof bio === 'string') updates.bio = bio.slice(0, 300).trim();
        if (Array.isArray(interests)) updates.interests = interests.map(String).slice(0, 20);
        if (Array.isArray(skills)) updates.skills = skills.map(String).slice(0, 20);

        if (req.file) {
            const uploaded = await cloudinary.uploader.upload(req.file.path, {
                folder: 'linkup_avatars',
                resource_type: 'image',
            });
            updates.avatar = uploaded.secure_url;
        }

        const updatedUser = await user.findByIdAndUpdate(userId, updates, { new: true }).select('-password -__v');
        if (!updatedUser) return res.status(404).json({ message: "User not found" });

        res.status(200).json({ success: true, userprofile: updatedUser });
    } catch (err) {
        console.error("Update Profile Error:", err);
        res.status(500).json({ message: "Failed to update profile" });
    }
};

const Like = require('../models/like.model')
const Comment = require('../models/coments.model')
const SavedPost = require('../models/savedPost.model')
const Notification = require('../models/notification.model')
const bcrypt = require('bcrypt')

const removeAvatar = async (req, res) => {
    try {
        const userId = req.user?._id;
        if (!userId) return res.status(401).json({ message: "Unauthorized" });

        const updatedUser = await user.findByIdAndUpdate(
            userId,
            { $set: { avatar: '' } },
            { new: true }
        ).select('-password -__v');

        res.status(200).json({ success: true, userprofile: updatedUser });
    } catch (err) {
        console.error("Remove Avatar Error:", err);
        res.status(500).json({ message: "Failed to remove avatar" });
    }
};

const deleteAccount = async (req, res) => {
    try {
        const userId = req.user?._id;
        if (!userId) return res.status(401).json({ message: "Unauthorized" });

        const { password } = req.body || {};
        const userDoc = await user.findById(userId);
        if (!userDoc) return res.status(404).json({ message: "User not found" });

        if (password) {
            const isMatch = await bcrypt.compare(String(password), userDoc.password);
            if (!isMatch) {
                return res.status(401).json({ message: "Incorrect password" });
            }
        }

        const userPosts = await posts.find({ username: userId }).select('_id').lean();
        const postIds = userPosts.map((p) => p._id);

        await Promise.all([
            posts.deleteMany({ username: userId }),
            Like.deleteMany({ $or: [{ user: userId }, { post: { $in: postIds } }] }),
            Comment.deleteMany({ $or: [{ user: userId }, { post: { $in: postIds } }] }),
            SavedPost.deleteMany({ $or: [{ user: userId }, { post: { $in: postIds } }] }),
            Follow.deleteMany({ $or: [{ follower: userId }, { following: userId }] }),
            Notification.deleteMany({ $or: [{ recipient: userId }, { sender: userId }] }),
            user.deleteOne({ _id: userId }),
        ]);

        res.clearCookie('token');
        res.status(200).json({ success: true, message: "Account deleted successfully" });
    } catch (err) {
        console.error("Delete Account Error:", err);
        res.status(500).json({ message: "Failed to delete account" });
    }
};

module.exports= {seeprofile,seeuserposts,seeuserfollowers,seeuserfollowing,getAnyUserProfile,updateProfile,removeAvatar,deleteAccount}
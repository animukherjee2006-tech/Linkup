const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const upload = require('../middleware/multer.middleware');
const {
  loadCommunity,
  requireAcceptedMember,
  requireCommunityRole,
} = require('../middleware/community.middleware');

const communityController = require('../controller/community.controller');
const membershipController = require('../controller/communityMembership.controller');
const postController = require('../controller/communityPost.controller');
const chatController = require('../controller/communityChat.controller');

// User's own communities
router.get('/me/all', authMiddleware, communityController.getMyCommunities);

// Community CRUD & Discovery
router.post(
  '/',
  authMiddleware,
  upload.fields([
    { name: 'profileImage', maxCount: 1 },
    { name: 'coverImage', maxCount: 1 },
  ]),
  communityController.createCommunity
);
router.get('/', authMiddleware, communityController.exploreCommunities);
router.get('/:communityId', authMiddleware, loadCommunity, communityController.getCommunityDetails);
router.put(
  '/:communityId',
  authMiddleware,
  loadCommunity,
  requireCommunityRole('owner', 'admin'),
  upload.fields([
    { name: 'profileImage', maxCount: 1 },
    { name: 'coverImage', maxCount: 1 },
  ]),
  communityController.updateCommunity
);
router.delete(
  '/:communityId',
  authMiddleware,
  loadCommunity,
  requireCommunityRole('owner'),
  communityController.deleteCommunity
);
router.post(
  '/:communityId/transfer-ownership',
  authMiddleware,
  loadCommunity,
  requireCommunityRole('owner'),
  communityController.transferOwnership
);

// Membership & Requests
router.post('/:communityId/join', authMiddleware, loadCommunity, membershipController.requestToJoin);
router.delete(
  '/:communityId/join-request',
  authMiddleware,
  loadCommunity,
  membershipController.cancelJoinRequest
);
router.delete('/:communityId/leave', authMiddleware, loadCommunity, membershipController.leaveCommunity);

router.get(
  '/:communityId/requests',
  authMiddleware,
  loadCommunity,
  requireCommunityRole('owner', 'admin'),
  membershipController.getPendingRequests
);
router.patch(
  '/:communityId/requests/:userId',
  authMiddleware,
  loadCommunity,
  requireCommunityRole('owner', 'admin'),
  membershipController.handleJoinRequest
);

router.get('/:communityId/members', authMiddleware, loadCommunity, membershipController.getMembers);
router.delete(
  '/:communityId/members/:userId',
  authMiddleware,
  loadCommunity,
  requireCommunityRole('owner', 'admin'),
  membershipController.removeMember
);
router.patch(
  '/:communityId/members/:userId/role',
  authMiddleware,
  loadCommunity,
  requireCommunityRole('owner', 'admin'),
  membershipController.updateMemberRole
);
router.post(
  '/:communityId/members/:userId/ban',
  authMiddleware,
  loadCommunity,
  requireCommunityRole('owner', 'admin'),
  membershipController.banMember
);

// Community Posts
router.post(
  '/:communityId/posts',
  authMiddleware,
  loadCommunity,
  requireAcceptedMember,
  upload.array('images', 5),
  postController.createCommunityPost
);
router.get('/:communityId/posts', authMiddleware, loadCommunity, postController.getCommunityPosts);
router.put(
  '/:communityId/posts/:postId',
  authMiddleware,
  loadCommunity,
  requireAcceptedMember,
  postController.updateCommunityPost
);
router.delete(
  '/:communityId/posts/:postId',
  authMiddleware,
  loadCommunity,
  requireAcceptedMember,
  postController.deleteCommunityPost
);
router.post(
  '/:communityId/posts/:postId/like',
  authMiddleware,
  loadCommunity,
  postController.toggleLikePost
);
router.post(
  '/:communityId/posts/:postId/comment',
  authMiddleware,
  loadCommunity,
  requireAcceptedMember,
  postController.addCommentToPost
);

// Community Group Chat
router.get(
  '/:communityId/messages',
  authMiddleware,
  loadCommunity,
  requireAcceptedMember,
  chatController.getMessages
);
router.get(
  '/:communityId/messages/pinned',
  authMiddleware,
  loadCommunity,
  requireAcceptedMember,
  chatController.getPinnedMessages
);
router.post(
  '/:communityId/messages',
  authMiddleware,
  loadCommunity,
  requireAcceptedMember,
  upload.array('attachments', 4),
  chatController.sendMessage
);
router.patch(
  '/:communityId/messages/:messageId',
  authMiddleware,
  loadCommunity,
  requireAcceptedMember,
  chatController.editMessage
);
router.delete(
  '/:communityId/messages/:messageId',
  authMiddleware,
  loadCommunity,
  requireAcceptedMember,
  chatController.deleteMessage
);
router.post(
  '/:communityId/messages/:messageId/reactions',
  authMiddleware,
  loadCommunity,
  requireAcceptedMember,
  chatController.toggleReaction
);
router.post(
  '/:communityId/messages/:messageId/pin',
  authMiddleware,
  loadCommunity,
  requireCommunityRole('owner', 'admin', 'moderator'),
  chatController.togglePinMessage
);

module.exports = router;

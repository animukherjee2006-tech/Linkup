const express= require('express')
const upload= require('../middleware/multer.middleware')
const uploadfile= require('../controller/upload.controller')
const authmiddleware= require("../middleware/auth.middleware")
const router=express.Router()

router.post('/makepost',authmiddleware,upload.single("file"),uploadfile.uploadfile)
router.get("/seeposts",authmiddleware,uploadfile.seeposts)
router.get("/searchposts",authmiddleware,uploadfile.searchPosts)
router.get("/reels", authmiddleware, uploadfile.getReels)
router.get("/saved", authmiddleware, uploadfile.getSavedPosts)
router.put("/:postId", authmiddleware, uploadfile.updatePost)
router.delete("/:postId", authmiddleware, uploadfile.deletePost)
router.post("/:postId/save", authmiddleware, uploadfile.toggleSavePost)
router.post("/:postId/share", authmiddleware, uploadfile.sharePost)

module.exports= router
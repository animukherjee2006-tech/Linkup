const mongoose=require('mongoose')

const likeschema= new mongoose.Schema({
    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'User',
        required:true
    },

    post:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Posts',
        required:true
    }
},{
    timestamps:true
})

const likemodel= mongoose.model('Like',likeschema)
likeschema.index({ user: 1, post: 1 }, { unique: true })

module.exports= likemodel
const express= require('express');
const authroutes= require('../src/routes/auth.routes')
const postroutes=require("../src/routes/upload.routes")
const followroutes= require("../src/routes/follow.route")
const likeroutes= require('../src/routes/like.route')
const userpost=require('../src/routes/profile.route')
const chatroutes= require('../src/routes/chat.routes')
<<<<<<< HEAD
const commentroutes = require('../src/routes/commentRoute')
=======
const communityroutes = require('../src/routes/community.routes')
const notificationroutes = require('../src/routes/notification.routes')
>>>>>>> 428727c (added community feature)
const cookieparser= require('cookie-parser')
const cors= require('cors')
const app= express();
const allowedOrigins = [
    'http://localhost:5173',
    'https://linkup-1-frontend.onrender.com'
];

app.use(express.json())
app.use(cookieparser())
app.set('trust proxy', 1);

app.use(cors({
    origin: allowedOrigins, // Frontend URL
    credentials: true,               
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.urlencoded({ extended: true }))

app.use('/api/auth',authroutes)
app.use('/api/posts',postroutes)
app.use('/api/followroute',followroutes)
app.use('/api/likeroute',likeroutes)
app.use('/api/userpost',userpost)
app.use('/api/chat',chatroutes)
<<<<<<< HEAD
app.use('/api/comment',commentroutes)
=======
app.use('/api/communities', communityroutes)
app.use('/api/notifications', notificationroutes)
>>>>>>> 428727c (added community feature)



module.exports= app
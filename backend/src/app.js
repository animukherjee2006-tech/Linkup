
const express = require('express');

const authroutes = require('../src/routes/auth.routes');
const postroutes = require('../src/routes/upload.routes');
const followroutes = require('../src/routes/follow.route');
const likeroutes = require('../src/routes/like.route');
const userpost = require('../src/routes/profile.route');
const chatroutes = require('../src/routes/chat.routes');
const commentroutes = require('../src/routes/commentRoute');
const communityroutes = require('../src/routes/community.routes');
const notificationroutes = require('../src/routes/notification.routes')
const discoveryroutes = require('../src/routes/discovery.routes')
const aiAssistantRoutes = require('../src/routes/aiAssistant.routes');

const cookieparser = require('cookie-parser');
const cors = require('cors');

const app = express();

const allowedOrigins = [
    'http://localhost:5173',
    'https://linkup-1-frontend.onrender.com'
];

app.use(express.json());
app.use(cookieparser());

app.set('trust proxy', 1);

app.use(cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/auth', authroutes);
app.use('/api/posts', postroutes);
app.use('/api/followroute', followroutes);
app.use('/api/likeroute', likeroutes);
app.use('/api/userpost', userpost);
app.use('/api/chat', chatroutes);
app.use('/api/comment', commentroutes);
app.use('/api/communities', communityroutes);
app.use('/api/notifications', notificationroutes)
app.use('/api/discovery', discoveryroutes)
app.use('/api/ai-assistant', aiAssistantRoutes);

module.exports = app;

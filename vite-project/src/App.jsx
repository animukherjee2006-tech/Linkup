
import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// Components
import Proctedroute from './components/Proctedroute';
import Mainlayout from './layout/Mainlayout';
import ForgotPassword from './components/ForgotPassword';

// Public Pages
import Landing from './pages/landing';
import Login from './pages/login';
import Register from './pages/register';

// Protected Pages
import Home from './pages/Home';
import Profile from './pages/Profile';
import Search from './pages/Search';
import Settings from './pages/Settings';
import CreatePost from './pages/Createpost';
import ChatPage from './pages/ChatPage';
import OtherUserProfile from './pages/OtherUserProfile';

// Community Pages
import ExploreCommunities from './pages/communities/ExploreCommunities';
import CreateCommunity from './pages/communities/CreateCommunity';
import MyCommunities from './pages/communities/MyCommunities';
import CommunityDetails from './pages/communities/CommunityDetails';
import Explore from './pages/Explore';
import LinkupAI from './pages/LinkupAI';
import Reels from './pages/Reels';
import Saved from './pages/Saved';

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        {/* Protected Routes */}
        <Route element={<Proctedroute />}>
          <Route path="/mainlayout" element={<Mainlayout />}>

            {/* Dashboard */}
            <Route index element={<Home />} />
            <Route path="home" element={<Home />} />
            <Route path="create-post" element={<CreatePost />} />

            {/* Profile */}
            <Route path="profile" element={<Profile />} />
            <Route path="profile/:id" element={<Profile />} />
            <Route
              path="otherprofile/:id"
              element={<OtherUserProfile />}
            />

            {/* Other Features */}
            <Route path="search" element={<Search />} />
            <Route path="explore" element={<Explore />} />
            <Route path="reels" element={<Reels />} />
            <Route path="saved" element={<Saved />} />
            <Route path="ai-assistant" element={<LinkupAI />} />
            <Route path="settings" element={<Settings />} />
            <Route path="chat" element={<ChatPage />} />

            {/* Communities */}
            <Route path="communities" element={<ExploreCommunities />} />
            <Route
              path="communities/create"
              element={<CreateCommunity />}
            />
            <Route
              path="communities/my"
              element={<MyCommunities />}
            />
            <Route
              path="communities/:slug"
              element={<CommunityDetails />}
            />

          </Route>
        </Route>

      </Routes>
    </BrowserRouter>
  );
}

export default App;
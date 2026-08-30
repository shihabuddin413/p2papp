import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar';
import MobileBottomNav from './components/MobileBottomNav';
import UserSupportBannerNotification from './components/UserSupportBannerNotification';
import UserOrderBannerNotification from './components/UserOrderBannerNotification';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import P2PHome from './pages/P2PHome';
import CreateOffer from './pages/CreateOffer';
import DirectExchange from './pages/DirectExchange';
import MyOrders from './pages/MyOrders';
import OrderDetail from './pages/OrderDetail';
import Profile from './pages/Profile';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import AdminOrderRoom from './pages/AdminOrderRoom';
import CreateEditBlogPost from './pages/CreateEditBlogPost';
import BlogPostDetail from './pages/BlogPostDetail';
import CustomerSupport from './pages/CustomerSupport';
import MyOffers from './pages/MyOffers';

function ProtectedUserRoute({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function ProtectedAdminRoute({ children }) {
  const { admin } = useAuth();
  if (!admin) return <Navigate to="/admin/login" replace />;
  return children;
}

function ProtectedUserOrAdminRoute({ children }) {
  const { user, admin } = useAuth();
  if (!user && !admin) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <UserSupportBannerNotification />
          <UserOrderBannerNotification />
          <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Navbar />
            <main style={{ flex: 1 }}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/profile" element={<Profile />} />

                {/* Customer Support Desk */}
                <Route path="/support" element={<ProtectedUserOrAdminRoute><CustomerSupport /></ProtectedUserOrAdminRoute>} />

                {/* Public & User Blog Reader & Editor Routes */}
                <Route path="/blog/post/:id" element={<BlogPostDetail />} />
                <Route path="/blog/create" element={<ProtectedUserOrAdminRoute><CreateEditBlogPost /></ProtectedUserOrAdminRoute>} />
                <Route path="/blog/edit/:id" element={<ProtectedUserOrAdminRoute><CreateEditBlogPost /></ProtectedUserOrAdminRoute>} />

                {/* Protected User Routes */}
                <Route path="/p2p" element={<ProtectedUserRoute><P2PHome /></ProtectedUserRoute>} />
                <Route path="/create-offer" element={<ProtectedUserRoute><CreateOffer /></ProtectedUserRoute>} />
                <Route path="/my-offers" element={<ProtectedUserRoute><MyOffers /></ProtectedUserRoute>} />
                <Route path="/exchange" element={<ProtectedUserRoute><DirectExchange /></ProtectedUserRoute>} />
                <Route path="/my-orders" element={<ProtectedUserRoute><MyOrders /></ProtectedUserRoute>} />
                <Route path="/order/:id" element={<ProtectedUserRoute><OrderDetail /></ProtectedUserRoute>} />

                {/* Super Admin Portal Routes */}
                <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin/dashboard" element={<ProtectedAdminRoute><AdminDashboard /></ProtectedAdminRoute>} />
                <Route path="/admin/orders/:id" element={<ProtectedAdminRoute><AdminOrderRoom /></ProtectedAdminRoute>} />
                <Route path="/admin/blog/create" element={<ProtectedAdminRoute><CreateEditBlogPost /></ProtectedAdminRoute>} />
                <Route path="/admin/blog/edit/:id" element={<ProtectedAdminRoute><CreateEditBlogPost /></ProtectedAdminRoute>} />
                <Route path="/admin/blog/post/:id" element={<ProtectedAdminRoute><BlogPostDetail /></ProtectedAdminRoute>} />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <MobileBottomNav />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

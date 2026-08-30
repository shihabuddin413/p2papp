import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import OrderBadge from '../components/OrderBadge';
import SingleOfferModal from '../components/SingleOfferModal';
import AdminBannerNotification from '../components/AdminBannerNotification';
import { 
  ShieldCheck, ShieldAlert, Users, User, ShoppingBag, Clock, ArrowLeftRight, Save, 
  RefreshCw, Eye, LayoutDashboard, Tag, Settings, ExternalLink, Bell, AlertTriangle, 
  Calendar, Archive, RotateCcw, BookOpen, Heart, Flame, Rocket, Edit3, Trash2, Plus, 
  Tv, Sparkles, Headphones, Send, MessageSquare, CheckCircle2, AlertCircle, Search, Star, Sliders, X, Megaphone, GripVertical
} from 'lucide-react';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [notificationSubTab, setNotificationSubTab] = useState('all');
  const [ordersSubTab, setOrdersSubTab] = useState('all'); // 'all', 'p2p', 'exchange'
  const [ordersStatusFilter, setOrdersStatusFilter] = useState('ALL'); // 'ALL', 'ACTIVE', 'SETTLED_EXECUTED', 'CANCELLED'
  const [newOrderNotifications, setNewOrderNotifications] = useState([]);
  const [data, setData] = useState(null);
  const [blogPosts, setBlogPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [buyRate, setBuyRate] = useState('');
  const [sellRate, setSellRate] = useState('');
  const [rateMsg, setRateMsg] = useState('');
  const [rateError, setRateError] = useState('');
  const [selectedOfferId, setSelectedOfferId] = useState(null);

  // Cancel Requests State
  const [cancelRequests, setCancelRequests] = useState([]);
  const [cancelFeedbacks, setCancelFeedbacks] = useState({}); // { [orderId]: string }
  const [cancelActionLoading, setCancelActionLoading] = useState(null); // orderId being processed

  // Home Banners Manager State & Drag-and-Drop Reordering
  const [adminBanners, setAdminBanners] = useState([]);
  const [showBannerModal, setShowBannerModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [draggedBannerIdx, setDraggedBannerIdx] = useState(null);
  const [dragOverBannerIdx, setDragOverBannerIdx] = useState(null);
  const [bannerForm, setBannerForm] = useState({
    title: '',
    desc: '',
    icon_name: 'Users',
    gradient: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
    shadow: '0 4px 12px rgba(99, 102, 241, 0.3)',
    sort_order: 1,
    is_active: 1
  });

  // Customer Support State
  const [supportTickets, setSupportTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketMessages, setTicketMessages] = useState([]);
  const [adminReplyText, setAdminReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [csFilter, setCsFilter] = useState('ALL');
  const [csSearch, setCsSearch] = useState('');

  const messagesEndRef = useRef(null);
  const selectedTicketRef = useRef(selectedTicket);

  useEffect(() => {
    selectedTicketRef.current = selectedTicket;
  }, [selectedTicket]);

  // Persistent Cleared Support Notification IDs
  const [clearedTicketIds, setClearedTicketIds] = useState(() => {
    try {
      const saved = localStorage.getItem('etaka_cleared_support_notifs');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const handleClearSingleSupportNotif = (ticketId, e) => {
    if (e) e.stopPropagation();
    setClearedTicketIds(prev => {
      const updated = [...prev, ticketId];
      try {
        localStorage.setItem('etaka_cleared_support_notifs', JSON.stringify(updated));
      } catch (err) {}
      return updated;
    });
  };

  const handleClearAllSupportNotifs = () => {
    if (!window.confirm('Clear all support ticket notifications from the log?')) return;
    const allIds = supportTickets.map(t => t.id);
    setClearedTicketIds(allIds);
    try {
      localStorage.setItem('etaka_cleared_support_notifs', JSON.stringify(allIds));
    } catch (err) {}
  };

  // Persistent Archived Notification IDs
  const [archivedIds, setArchivedIds] = useState(() => {
    try {
      const saved = localStorage.getItem('etaka_archived_appeals');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const { authFetch } = useAuth();

  const getStatusText = (status) => {
    switch (status) {
      case 'PENDING': return 'Pending Payment';
      case 'PAYMENT_SENT': return 'Payment Sent';
      case 'PAYMENT_CONFIRMED': return 'Payment Confirmed';
      case 'SETTLED': return 'Settled by Admin';
      case 'EXECUTED': return 'Executed';
      case 'IN_APPEAL': return 'In Appeal';
      case 'CANCELLED': return 'Cancelled';
      default: return status;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'SETTLED':
      case 'PAYMENT_CONFIRMED': return '#10b981';
      case 'EXECUTED': return '#06b6d4';
      case 'IN_APPEAL':
      case 'CANCELLED': return '#ef4444';
      case 'PAYMENT_SENT': return '#0284c7';
      default: return '#d97706';
    }
  };

  const fetchBlogPosts = async () => {
    try {
      const res = await fetch('/api/blog/posts');
      const resData = await res.json();
      if (resData.success) {
        setBlogPosts(resData.posts);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchSupportTickets = async () => {
    try {
      const res = await authFetch('/api/support/admin/tickets', {}, true);
      const resData = await res.json();
      if (resData.success) {
        setSupportTickets(resData.tickets);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchTicketMessages = async (ticketId) => {
    try {
      const res = await authFetch(`/api/support/admin/tickets/${ticketId}`, {}, true);
      const resData = await res.json();
      if (resData.success) {
        setSelectedTicket(resData.ticket);
        setTicketMessages(resData.messages || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRequestTicketRating = async (ticketId) => {
    try {
      const res = await authFetch(`/api/support/admin/tickets/${ticketId}/request-rating`, {
        method: 'POST'
      }, true);
      const resData = await res.json();
      if (resData.success) {
        fetchTicketMessages(ticketId);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSendAdminReply = async (e) => {
    e.preventDefault();
    if (!adminReplyText.trim() || !selectedTicket) return;

    const reply = adminReplyText.trim();
    setAdminReplyText('');

    // Optimistic local update for instant real-time feel
    const tempMsg = {
      id: 'temp-' + Date.now(),
      ticket_id: selectedTicket.id,
      sender_type: 'ADMIN',
      sender_name: 'CS Moderator',
      message: reply,
      created_at: new Date().toISOString()
    };

    setTicketMessages(prev => [...prev, tempMsg]);
    setSendingReply(true);

    try {
      const res = await authFetch(`/api/support/admin/tickets/${selectedTicket.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ message: reply })
      }, true);
      const resData = await res.json();
      if (resData.success) {
        fetchTicketMessages(selectedTicket.id);
        fetchSupportTickets();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSendingReply(false);
    }
  };

  const handleToggleTicketStatus = async (ticketId, newStatus) => {
    try {
      const res = await authFetch(`/api/support/admin/tickets/${ticketId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus })
      }, true);
      const resData = await res.json();
      if (resData.success) {
        fetchTicketMessages(ticketId);
        fetchSupportTickets();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Home Banners Management Handlers
  const fetchAdminBanners = async () => {
    try {
      const res = await authFetch('/api/admin/banners', {}, true);
      const resData = await res.json();
      if (resData.success) {
        setAdminBanners(resData.banners);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // HTML5 Drag-and-Drop Reordering Handlers
  const handleBannerDragStart = (e, index) => {
    setDraggedBannerIdx(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index);
  };

  const handleBannerDragOver = (e, index) => {
    e.preventDefault();
    if (dragOverBannerIdx !== index) {
      setDragOverBannerIdx(index);
    }
  };

  const handleBannerDrop = async (e, targetIndex) => {
    e.preventDefault();
    if (draggedBannerIdx === null || draggedBannerIdx === targetIndex) {
      setDraggedBannerIdx(null);
      setDragOverBannerIdx(null);
      return;
    }

    const reordered = [...adminBanners];
    const [movedItem] = reordered.splice(draggedBannerIdx, 1);
    reordered.splice(targetIndex, 0, movedItem);

    // Re-assign 1-based sort order
    const updatedWithOrders = reordered.map((item, idx) => ({
      ...item,
      sort_order: idx + 1
    }));

    // Optimistic UI update
    setAdminBanners(updatedWithOrders);
    setDraggedBannerIdx(null);
    setDragOverBannerIdx(null);

    // Persist reorder to database
    try {
      const bannerOrders = updatedWithOrders.map(b => ({ id: b.id, sort_order: b.sort_order }));
      await authFetch('/api/admin/banners/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bannerOrders })
      }, true);
    } catch (err) {
      console.error(err);
      fetchAdminBanners();
    }
  };

  const handleOpenCreateBanner = () => {
    setEditingBanner(null);
    setBannerForm({
      title: '',
      desc: '',
      icon_name: 'Users',
      gradient: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
      shadow: '0 4px 12px rgba(99, 102, 241, 0.3)',
      sort_order: adminBanners.length + 1,
      is_active: 1
    });
    setShowBannerModal(true);
  };

  const handleOpenEditBanner = (b) => {
    setEditingBanner(b);
    setBannerForm({
      title: b.title,
      desc: b.desc,
      icon_name: b.icon_name || 'Users',
      gradient: b.gradient || 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
      shadow: b.shadow || '0 4px 12px rgba(99, 102, 241, 0.3)',
      sort_order: b.sort_order || 1,
      is_active: b.is_active !== undefined ? b.is_active : 1
    });
    setShowBannerModal(true);
  };

  const handleSaveBanner = async (e) => {
    e.preventDefault();
    if (!bannerForm.title.trim() || !bannerForm.desc.trim()) return;

    try {
      let res;
      if (editingBanner) {
        res = await authFetch(`/api/admin/banners/${editingBanner.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bannerForm)
        }, true);
      } else {
        res = await authFetch('/api/admin/banners', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bannerForm)
        }, true);
      }

      const resData = await res.json();
      if (resData.success) {
        setShowBannerModal(false);
        setEditingBanner(null);
        fetchAdminBanners();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteBannerSlide = async (bannerId) => {
    if (!window.confirm('Are you sure you want to delete this home banner slide?')) return;
    try {
      const res = await authFetch(`/api/admin/banners/${bannerId}`, { method: 'DELETE' }, true);
      const resData = await res.json();
      if (resData.success) {
        fetchAdminBanners();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleBannerStatus = async (b) => {
    try {
      const res = await authFetch(`/api/admin/banners/${b.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: b.is_active ? 0 : 1 })
      }, true);
      const resData = await res.json();
      if (resData.success) {
        fetchAdminBanners();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteTicket = async (ticketId, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm('Are you sure you want to permanently delete this support ticket and all its messages?')) {
      return;
    }

    try {
      const res = await authFetch(`/api/support/admin/tickets/${ticketId}`, {
        method: 'DELETE'
      }, true);
      const resData = await res.json();
      if (resData.success) {
        if (selectedTicket && (selectedTicket.id === ticketId || selectedTicket.universal_id === ticketId)) {
          setSelectedTicket(null);
          setTicketMessages([]);
        }
        fetchSupportTickets();
      } else {
        alert(resData.message || 'Failed to delete ticket');
      }
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  };

  const fetchDashboard = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const res = await authFetch('/api/admin/dashboard', {}, true);
      const resData = await res.json();
      if (resData.success) {
        setData(resData);
        if (resData.rates) {
          setBuyRate(resData.rates.buy_rate);
          setSellRate(resData.rates.sell_rate);
        }
      }
      await fetchBlogPosts();
      await fetchSupportTickets();
      await fetchAdminBanners();
      await fetchCancelRequests();
    } catch (err) {
      console.error(err);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const fetchCancelRequests = async () => {
    try {
      const res = await authFetch('/api/admin/cancel-requests', {}, true);
      const resData = await res.json();
      if (resData.success) {
        setCancelRequests(resData.requests);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCancelResponse = async (orderId, action) => {
    const feedback = cancelFeedbacks[orderId] || '';
    setCancelActionLoading(orderId);
    try {
      const res = await authFetch(`/api/admin/exchange/${orderId}/cancel-response`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, feedback })
      }, true);
      
      const text = await res.text();
      let resData = {};
      try {
        resData = text ? JSON.parse(text) : {};
      } catch (e) {
        throw new Error(`Server returned invalid response: ${text.slice(0, 100)}`);
      }

      if (res.ok && resData.success) {
        setCancelRequests(prev => prev.filter(r => r.id !== orderId));
        setCancelFeedbacks(prev => { const n = {...prev}; delete n[orderId]; return n; });
        fetchDashboard(false);
      } else {
        alert(resData.message || 'Action failed');
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setCancelActionLoading(null);
    }
  };

  useEffect(() => {
    fetchDashboard(true);
  }, []);

  useEffect(() => {
    if (activeTab === 'banners') {
      fetchAdminBanners();
    }
  }, [activeTab]);

  const [adminBannerNotif, setAdminBannerNotif] = useState(null);
  const [clearedOrderNotifIds, setClearedOrderNotifIds] = useState([]);

  // Socket.IO Real-Time Engine for Admin Console (All Metrics & Customer Support)
  useEffect(() => {
    const socket = io('http://localhost:5000', {
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      socket.emit('join_admin_cs');
      socket.emit('join_admin_dashboard');
    });

    // Real-Time System Metrics & Data Refresh Listener
    socket.on('admin_metrics_updated', () => {
      fetchDashboard(false);
    });

    // Real-Time New Order Placed Listener
    socket.on('admin_new_order_placed', (newOrderData) => {
      fetchDashboard(false);
      setNewOrderNotifications(prev => {
        if (prev.some(o => (o.id === newOrderData.id || o.universal_id === newOrderData.universal_id))) {
          return prev;
        }
        return [newOrderData, ...prev];
      });
      
      setAdminBannerNotif({
        ...newOrderData,
        universal_id: newOrderData.universal_id || `#${newOrderData.id}`,
        username: newOrderData.username || 'User',
        created_at: newOrderData.created_at || new Date().toISOString()
      });
    });

    // Real-Time Cancel Request Listener
    socket.on('admin_cancel_requested', (data) => {
      fetchCancelRequests();
      setAdminBannerNotif({
        ...data,
        universal_id: data.universal_id || `#${data.id}`,
        username: data.username || 'User',
        created_at: new Date().toISOString(),
        isCancelRequest: true
      });
    });

    // Real-Time Support Ticket Creation Listener
    socket.on('admin_support_ticket_created', () => {
      fetchSupportTickets();
    });

    // Real-Time User Registration Listener
    socket.on('admin_user_registered', (newUser) => {
      fetchDashboard();
    });

    // Instant Real-Time WebSocket Listener for Incoming User Messages & Tickets
    socket.on('new_cs_ticket_message', ({ ticketId, ticket, message }) => {
      fetchSupportTickets();
      if (selectedTicketRef.current && selectedTicketRef.current.id === ticketId) {
        setTicketMessages(prevMsgs => {
          const exists = prevMsgs.some(m => m.id === message.id || (m.id.toString().startsWith('temp-') && m.message === message.message));
          if (exists) {
            return prevMsgs.map(m => (m.id.toString().startsWith('temp-') && m.message === message.message) ? message : m);
          }
          return [...prevMsgs, message];
        });
      }
    });

    // Real-Time Ticket Status Update Listener
    socket.on('cs_ticket_status_updated', ({ ticketId, status }) => {
      setSupportTickets(prev => prev.map(t => t.id === ticketId ? { ...t, status } : t));
      if (selectedTicketRef.current && selectedTicketRef.current.id === ticketId) {
        setSelectedTicket(prev => prev ? { ...prev, status } : null);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Continuous Real-Time & Failsafe HTTP Polling for Customer Support Stream
  useEffect(() => {
    const pollSupportData = async () => {
      try {
        const res = await authFetch('/api/support/admin/tickets', {}, true);
        const resData = await res.json();
        if (resData.success && resData.tickets) {
          setSupportTickets(resData.tickets);
          if (activeTab === 'support' && !selectedTicketRef.current && resData.tickets.length > 0) {
            fetchTicketMessages(resData.tickets[0].id);
          }
        }
      } catch (e) {}

      if (activeTab === 'support' && selectedTicketRef.current) {
        try {
          const ticketId = selectedTicketRef.current.id;
          const res = await authFetch(`/api/support/admin/tickets/${ticketId}`, {}, true);
          const resData = await res.json();
          if (resData.success) {
            setSelectedTicket(resData.ticket);
            setTicketMessages(resData.messages || []);
          }
        } catch (e) {}
      }
    };

    pollSupportData();
    const intervalId = setInterval(pollSupportData, 2500);

    return () => {
      clearInterval(intervalId);
    };
  }, [activeTab]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [ticketMessages]);

  const handleArchiveNotification = (orderId) => {
    setArchivedIds(prev => {
      const updated = [...new Set([...prev, orderId])];
      try {
        localStorage.setItem('etaka_archived_appeals', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  const handleUnarchiveNotification = (orderId) => {
    setArchivedIds(prev => {
      const updated = prev.filter(id => id !== orderId);
      try {
        localStorage.setItem('etaka_archived_appeals', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  const handleUpdateRates = async (e) => {
    e.preventDefault();
    setRateMsg('');
    setRateError('');

    try {
      const res = await authFetch('/api/admin/exchange', {
        method: 'POST',
        body: JSON.stringify({ buy_rate: buyRate, sell_rate: sellRate })
      }, true);

      const resData = await res.json();
      if (!res.ok || !resData.success) {
        throw new Error(resData.message || 'Failed to update rates');
      }

      setRateMsg('Exchange rates updated successfully!');
      fetchDashboard();
    } catch (err) {
      setRateError(err.message);
    }
  };

  const handleUpdateOrderStatus = async (orderId, status) => {
    try {
      const res = await authFetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      }, true);
      const resData = await res.json();
      if (resData.success) {
        fetchDashboard();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Delete this blog post?')) return;
    try {
      const res = await authFetch(`/api/blog/posts/${postId}`, { method: 'DELETE' }, true);
      const resData = await res.json();
      if (resData.success) {
        fetchBlogPosts();
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return <div className="container" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading admin console...</div>;
  }

  const metrics = data ? data.metrics : {};
  const appealedOrders = data ? (data.appealedOrders || []) : [];

  // Filter Active vs Archived Appeals
  const activeAppealedOrders = appealedOrders.filter(o => !archivedIds.includes(o.id));
  const archivedAppealedOrders = appealedOrders.filter(o => archivedIds.includes(o.id));

  // Group appealed orders by date created/updated
  const groupOrdersByDate = (ordersList) => {
    const groups = {};
    const now = new Date();
    
    ordersList.forEach(order => {
      let dateStr = order.updated_at || order.created_at;
      if (dateStr && typeof dateStr === 'string' && !dateStr.endsWith('Z') && !dateStr.includes('T')) {
        dateStr = dateStr.replace(' ', 'T') + 'Z';
      }

      const d = new Date(dateStr);
      let dateLabel = isNaN(d.getTime()) 
        ? 'Unknown Date' 
        : d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
      
      if (!isNaN(d.getTime())) {
        const isToday = d.toDateString() === now.toDateString();
        const yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);
        const isYesterday = d.toDateString() === yesterday.toDateString();
        
        if (isToday) dateLabel = `Today — ${dateLabel}`;
        else if (isYesterday) dateLabel = `Yesterday — ${dateLabel}`;
      }

      if (!groups[dateLabel]) groups[dateLabel] = [];
      groups[dateLabel].push(order);
    });

    return groups;
  };

  const currentDisplayList = notificationSubTab === 'active' ? activeAppealedOrders : archivedAppealedOrders;
  const groupedAppeals = groupOrdersByDate(currentDisplayList);

  const totalBlogViews = blogPosts.reduce((acc, p) => acc + (p.views || 0), 0);
  const totalReactions = blogPosts.reduce((acc, p) => acc + (p.likes_count || 0) + (p.fire_count || 0) + (p.rocket_count || 0), 0);
  const visibleSupportTickets = supportTickets.filter(t => !clearedTicketIds.includes(t.id));
  const openSupportCount = visibleSupportTickets.filter(t => t.status === 'OPEN').length;

  const pendingOrdersFromData = (data?.orders || []).filter(o => ['PENDING', 'PAYMENT_SENT', 'PAYMENT_CONFIRMED', 'IN_APPEAL'].includes(o.status));
  const liveOrderIds = new Set(newOrderNotifications.map(n => n.id || n.universal_id));
  const dbOrdersFormatted = pendingOrdersFromData.map(o => ({
    id: o.id,
    universal_id: o.universal_id || `#${o.id}`,
    order_type: o.order_type,
    amount: o.amount,
    price: o.price,
    username: o.buyer_username || o.seller_username || 'User',
    created_at: o.created_at,
    status: o.status
  }));

  const allOrderNotifications = [
    ...newOrderNotifications,
    ...dbOrdersFormatted.filter(o => !liveOrderIds.has(o.id) && !liveOrderIds.has(o.universal_id))
  ];

  return (
    <div>
      {/* Top Banner Urgent Appeals Pop-up Notification */}
      <AdminBannerNotification bannerNotif={adminBannerNotif} />

      <div className="admin-layout animate-fade-in">
        
        {/* Admin Sidebar Navigation */}
        <aside className="admin-sidebar">
          <div style={{ padding: '8px 12px 16px', display: 'flex', alignItems: 'center', gap: '8px', color: '#d97706', fontWeight: 800, fontSize: '1.05rem', borderBottom: '1px solid var(--border-glass)' }}>
            <ShieldCheck size={20} /> Admin Console
          </div>

          <button 
            className={`admin-menu-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <LayoutDashboard size={18} /> Overview
          </button>

          <button 
            className={`admin-menu-item ${activeTab === 'support' ? 'active' : ''}`}
            onClick={() => { setActiveTab('support'); fetchSupportTickets(); }}
            style={{ position: 'relative' }}
          >
            <Headphones size={18} /> Support Tickets
            {openSupportCount > 0 && (
              <span style={{
                marginLeft: 'auto',
                background: '#0284c7',
                color: '#fff',
                padding: '2px 8px',
                borderRadius: '999px',
                fontSize: '0.7rem',
                fontWeight: 800
              }}>
                {openSupportCount}
              </span>
            )}
          </button>

          <button 
            className={`admin-menu-item ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => setActiveTab('notifications')}
            style={{ position: 'relative' }}
          >
            <Bell size={18} /> Notifications
            {(activeAppealedOrders.length + openSupportCount + allOrderNotifications.length) > 0 && (
              <span style={{
                marginLeft: 'auto',
                background: '#ef4444',
                color: '#fff',
                padding: '2px 8px',
                borderRadius: '999px',
                fontSize: '0.7rem',
                fontWeight: 800
              }}>
                {activeAppealedOrders.length + openSupportCount + allOrderNotifications.length}
              </span>
            )}
          </button>

          <button 
            className={`admin-menu-item ${activeTab === 'blog' ? 'active' : ''}`}
            onClick={() => setActiveTab('blog')}
          >
            <BookOpen size={18} /> Blog Manager
          </button>

          <button 
            className={`admin-menu-item ${activeTab === 'banners' ? 'active' : ''}`}
            onClick={() => { setActiveTab('banners'); fetchAdminBanners(); }}
          >
            <Sliders size={18} /> Home Banners
          </button>

          <button 
            className={`admin-menu-item ${activeTab === 'offers' ? 'active' : ''}`}
            onClick={() => setActiveTab('offers')}
          >
            <Tag size={18} /> Offers Directory
          </button>

          <button 
            className={`admin-menu-item ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <ShoppingBag size={18} /> Orders & Rooms
          </button>

          <button 
            className={`admin-menu-item ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={18} /> User Directory
          </button>

          <button 
            className={`admin-menu-item ${activeTab === 'exchange' ? 'active' : ''}`}
            onClick={() => setActiveTab('exchange')}
          >
            <Settings size={18} /> Rate Settings
          </button>

          <button 
            className={`admin-menu-item ${activeTab === 'cancel_requests' ? 'active' : ''}`}
            onClick={() => { setActiveTab('cancel_requests'); fetchCancelRequests(); }}
            style={{ position: 'relative' }}
          >
            <X size={18} /> Cancel Requests
            {cancelRequests.length > 0 && (
              <span style={{
                marginLeft: 'auto',
                background: '#f59e0b',
                color: '#fff',
                padding: '2px 8px',
                borderRadius: '999px',
                fontSize: '0.7rem',
                fontWeight: 800
              }}>
                {cancelRequests.length}
              </span>
            )}
          </button>

          <div style={{ marginTop: 'auto', paddingTop: '16px' }}>
            <button onClick={fetchDashboard} className="btn btn-secondary btn-sm" style={{ width: '100%' }}>
              <RefreshCw size={14} /> Refresh Data
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="admin-content">

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '14px' }}>
                <h2 style={{ fontSize: '1.8rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>Platform Metrics Overview</h2>
                
                <span style={{
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  color: '#10b981',
                  background: 'rgba(16, 185, 129, 0.15)',
                  padding: '5px 14px',
                  borderRadius: '999px',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 10px #10b981' }} />
                  ⚡ REALTIME WEBSOCKET METRICS STREAM ONLINE
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '32px' }}>
                <div className="glass-panel" style={{ padding: '20px' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '4px', fontWeight: 600 }}>Registered Users</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)' }}>{metrics.totalUsers || 0}</div>
                </div>

                <div className="glass-panel" style={{ padding: '20px' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '4px', fontWeight: 600 }}>Total Orders</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--secondary)' }}>{metrics.totalOrders || 0}</div>
                </div>

                <div 
                  className="glass-panel" 
                  style={{ padding: '20px', borderColor: 'rgba(2, 132, 199, 0.4)', cursor: 'pointer' }}
                  onClick={() => { setActiveTab('support'); fetchSupportTickets(); }}
                >
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '4px', fontWeight: 600 }}>Open Support Tickets</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0284c7' }}>{openSupportCount}</div>
                </div>

                <div 
                  className="glass-panel" 
                  style={{ padding: '20px', borderColor: 'rgba(239, 68, 68, 0.3)', cursor: 'pointer' }}
                  onClick={() => { setActiveTab('notifications'); setNotificationSubTab('active'); }}
                >
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '4px', fontWeight: 600 }}>Active Appeals</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#ef4444' }}>{activeAppealedOrders.length}</div>
                </div>

                <div className="glass-panel" style={{ padding: '20px' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '4px', fontWeight: 600 }}>Blog Articles</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--primary)' }}>{blogPosts.length}</div>
                </div>
              </div>

              {/* Recent Orders Section */}
              <div className="glass-panel" style={{ padding: '20px' }}>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '16px', color: 'var(--text-main)' }}>Recent System Orders</h3>
                
                {/* Desktop Table View */}
                <div className="table-container desktop-table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Universal Order ID</th>
                        <th>Type</th>
                        <th>Buyer</th>
                        <th>Seller</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data && data.orders && data.orders.slice(0, 5).map((o) => {
                        const displayUid = o.universal_id || `#${o.id}`;
                        return (
                          <tr key={o.id} className="table-row">
                            <td style={{ fontWeight: 800, color: 'var(--secondary)' }}>{displayUid}</td>
                            <td><span className={`badge ${o.order_type === 'P2P' ? 'badge-sent' : 'badge-pending'}`}>{o.order_type}</span></td>
                            <td>{o.buyer_username || 'System'}</td>
                            <td>{o.seller_username || 'System'}</td>
                            <td>{o.amount} @ ${o.price.toFixed(2)}</td>
                            <td><OrderBadge status={o.status} /></td>
                            <td>
                              <Link to={`/admin/orders/${o.universal_id || o.id}`} className="btn btn-sm btn-amber" style={{ borderRadius: '8px' }}>
                                {o.order_type === 'P2P' ? 'Admin Room' : 'View Details'} <ExternalLink size={12} />
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card ListView */}
                <div className="mobile-card-list">
                  {data && data.orders && data.orders.slice(0, 5).map((o) => {
                    const displayUid = o.universal_id || `#${o.id}`;
                    return (
                      <div key={o.id} className="mobile-data-card glass-panel">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="badge badge-sent" style={{ fontSize: '0.78rem', padding: '4px 10px', letterSpacing: '0.02em' }}>
                            {displayUid}
                          </span>

                          <div style={{ fontSize: '0.78rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ color: 'var(--text-main)', fontWeight: 700 }}>{o.order_type}</span>
                            <span style={{ color: 'var(--text-dim)' }}>•</span>
                            <span style={{ color: getStatusColor(o.status), fontWeight: 700 }}>
                              {getStatusText(o.status)}
                            </span>
                          </div>
                        </div>

                        <div style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-glass)', padding: '10px', borderRadius: '8px', fontSize: '0.85rem' }}>
                          <div>Buyer: <strong>{o.buyer_username || 'System'}</strong> | Seller: <strong>{o.seller_username || 'System'}</strong></div>
                          <div style={{ color: '#10b981', fontWeight: 700, marginTop: '2px' }}>{o.amount} Units @ ${o.price.toFixed(2)} (${(o.amount * o.price).toFixed(2)})</div>
                        </div>

                        <Link to={`/admin/orders/${o.universal_id || o.id}`} className="btn btn-amber btn-sm" style={{ width: '100%', justifyContent: 'center', borderRadius: '8px' }}>
                          {o.order_type === 'P2P' ? 'Admin Room' : 'View Details'} <ExternalLink size={14} />
                        </Link>
                      </div>
                    );
                  })}
                </div>

              </div>
            </div>
          )}

          {activeTab === 'support' && (() => {
            let filteredTickets = supportTickets.filter(t => {
              if (csFilter === 'OPEN' && t.status !== 'OPEN') return false;
              if (csFilter === 'RESOLVED' && t.status !== 'RESOLVED') return false;

              if (csSearch.trim()) {
                const q = csSearch.toLowerCase().trim();
                const matchId = String(t.id).includes(q) || (t.universal_id && t.universal_id.toLowerCase().includes(q));
                const matchUser = t.username && t.username.toLowerCase().includes(q);
                const matchSubject = t.subject && t.subject.toLowerCase().includes(q);
                const matchMsg = t.last_message && t.last_message.toLowerCase().includes(q);
                return matchId || matchUser || matchSubject || matchMsg;
              }

              return true;
            });

            if (selectedTicket) {
              filteredTickets = [
                ...filteredTickets.filter(t => t.id === selectedTicket.id),
                ...filteredTickets.filter(t => t.id !== selectedTicket.id)
              ];
            }

            return (
              <div className="animate-fade-in">
                {/* Top Desk Bar */}
                <div style={{
                  display: 'flex',
                  justify: 'space-between',
                  alignItems: 'center',
                  marginBottom: '20px',
                  flexWrap: 'wrap',
                  gap: '16px'
                }}>
                  <div>
                    <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
                      <Headphones size={26} color="#0284c7" /> Customer Support Desk
                    </h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px', margin: 0 }}>
                      Manage user inquiries, reply in real-time, and resolve CS tickets
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      color: '#10b981',
                      background: 'rgba(16, 185, 129, 0.15)',
                      padding: '4px 12px',
                      borderRadius: '999px',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}>
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }} />
                      REALTIME STREAM ACTIVE
                    </span>

                    <button onClick={fetchSupportTickets} className="btn btn-secondary btn-sm" style={{ borderRadius: '999px', padding: '6px 16px' }}>
                      <RefreshCw size={14} /> Refresh
                    </button>
                  </div>
                </div>

                {/* Tickets Filter & Search Toolbar */}
                <div className="glass-panel" style={{ padding: '14px 18px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                  <div style={{ display: 'flex', gap: '8px', overflowX: 'auto' }}>
                    <button
                      onClick={() => setCsFilter('ALL')}
                      className={`btn btn-sm ${csFilter === 'ALL' ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ borderRadius: '999px', padding: '4px 16px', fontSize: '0.82rem' }}
                    >
                      All Tickets ({supportTickets.length})
                    </button>
                    <button
                      onClick={() => setCsFilter('OPEN')}
                      className={`btn btn-sm ${csFilter === 'OPEN' ? 'btn-amber' : 'btn-secondary'}`}
                      style={{ borderRadius: '999px', padding: '4px 16px', fontSize: '0.82rem' }}
                    >
                      🟡 Open ({supportTickets.filter(t => t.status === 'OPEN').length})
                    </button>
                    <button
                      onClick={() => setCsFilter('RESOLVED')}
                      className={`btn btn-sm ${csFilter === 'RESOLVED' ? 'btn-success' : 'btn-secondary'}`}
                      style={{ borderRadius: '999px', padding: '4px 16px', fontSize: '0.82rem' }}
                    >
                      🟢 Resolved ({supportTickets.filter(t => t.status === 'RESOLVED').length})
                    </button>
                  </div>

                  <div style={{ position: 'relative', width: '260px' }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Search by user or subject..."
                      value={csSearch}
                      onChange={(e) => setCsSearch(e.target.value)}
                      style={{ paddingLeft: '34px', height: '36px', fontSize: '0.84rem', borderRadius: '999px' }}
                    />
                    <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '10px' }} />
                  </div>
                </div>

                {/* Split View Layout: Tickets List Left (340px), Live Chat Stream Right */}
                <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: '20px' }} className="cs-split-layout">
                  
                  {/* Tickets Directory List */}
                  <div className="glass-panel" style={{ padding: '16px', display: 'flex', flexDirection: 'column', height: '580px' }}>
                    <div style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>Inquiries Queue</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{filteredTickets.length} matching</span>
                    </div>

                    {filteredTickets.length === 0 ? (
                      <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 10px', fontSize: '0.88rem' }}>
                        No support tickets match your filter.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', overflowY: 'auto', flex: 1, paddingRight: '4px' }}>
                        {filteredTickets.map((t) => {
                          const isSelected = selectedTicket && selectedTicket.id === t.id;
                          const isUserLatest = t.last_message && !t.last_message.startsWith('CS Reply:');
                          return (
                            <div 
                              key={t.id} 
                              onClick={() => fetchTicketMessages(t.id)}
                              style={{
                                padding: '12px 14px',
                                borderRadius: '12px',
                                background: isSelected 
                                  ? 'linear-gradient(135deg, rgba(2, 132, 199, 0.22) 0%, rgba(99, 102, 241, 0.18) 100%)' 
                                  : 'var(--bg-glass)',
                                border: isSelected ? '2px solid #0284c7' : '1px solid var(--border-glass)',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                boxShadow: isSelected ? '0 4px 18px rgba(2, 132, 199, 0.35)' : 'none'
                              }}
                            >
                              {isSelected && (
                                <div style={{ marginBottom: '6px' }}>
                                  <span style={{ 
                                    background: 'linear-gradient(135deg, #0284c7 0%, #4338ca 100%)', 
                                    color: '#fff', 
                                    fontSize: '0.68rem', 
                                    padding: '2px 10px', 
                                    borderRadius: '999px',
                                    fontWeight: 800,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    boxShadow: '0 0 8px rgba(2, 132, 199, 0.4)'
                                  }}>
                                    💬 CURRENTLY CHATTING
                                  </span>
                                </div>
                              )}
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  {isUserLatest && t.status === 'OPEN' && (
                                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444', boxShadow: '0 0 8px #ef4444' }} title="New User Message" />
                                  )}
                                  <span style={{ fontWeight: 800, color: 'var(--text-main)', fontSize: '0.9rem' }}>
                                    {t.universal_id || `CS-${t.id}`} • {t.username}
                                  </span>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span className={`badge ${t.status === 'OPEN' ? 'badge-pending' : 'badge-settled'}`} style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
                                    {t.status}
                                  </span>
                                  <button
                                    onClick={(e) => handleDeleteTicket(t.id, e)}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      color: '#ef4444',
                                      cursor: 'pointer',
                                      padding: '2px 4px',
                                      borderRadius: '4px',
                                      opacity: 0.7,
                                      transition: 'opacity 0.15s ease'
                                    }}
                                    title="Delete Ticket permanently"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>

                              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--secondary)', marginBottom: '4px' }}>
                                {t.subject || 'Support Ticket'}
                              </div>

                              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0 0 6px 0', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                {t.last_message || 'Inquiry created'}
                              </p>

                              <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', textAlign: 'right' }}>
                                {new Date(t.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Selected Ticket Chat Console */}
                  <div className="glass-panel" style={{ padding: '0', borderRadius: '16px', overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '580px' }}>
                    {selectedTicket ? (
                      <>
                        {/* Live Chat Room Top Banner - Light & Clean Glass Styling */}
                        <div style={{
                          padding: '14px 20px',
                          background: 'var(--bg-glass)',
                          borderBottom: '1px solid var(--border-glass)',
                          display: 'flex',
                          justify: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '12px',
                          backdropFilter: 'blur(10px)'
                        }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {/* Top Row: Ticket ID Badge, User Pill, & Status Badge */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{ 
                                fontWeight: 800, 
                                color: 'var(--text-main)', 
                                fontSize: '1rem',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px'
                              }}>
                                {selectedTicket.universal_id || `CS-${selectedTicket.id}`}
                              </span>

                              <span style={{ color: 'var(--text-dim)', fontSize: '0.8rem' }}>•</span>

                              <span style={{ 
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                color: '#0284c7',
                                background: 'rgba(2, 132, 199, 0.12)',
                                border: '1px solid rgba(2, 132, 199, 0.25)',
                                padding: '2px 10px',
                                borderRadius: '999px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}>
                                <User size={13} /> {selectedTicket.username}
                              </span>

                              <span className={`badge ${selectedTicket.status === 'OPEN' ? 'badge-pending' : 'badge-settled'}`} style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
                                {selectedTicket.status}
                              </span>
                            </div>

                            {/* Bottom Row: Subject & Rating Feedback */}
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                              <span>Subject: <strong style={{ color: 'var(--text-main)', fontWeight: 700 }}>{selectedTicket.subject}</strong></span>

                              {selectedTicket.rating && (
                                <span style={{ 
                                  color: '#d97706', 
                                  fontSize: '0.75rem',
                                  fontWeight: 700, 
                                  background: 'rgba(245, 158, 11, 0.12)',
                                  border: '1px solid rgba(245, 158, 11, 0.25)',
                                  padding: '2px 10px',
                                  borderRadius: '999px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}>
                                  {'⭐'.repeat(selectedTicket.rating)} ({selectedTicket.rating}/5)
                                  {selectedTicket.rating_feedback && <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}> — "{selectedTicket.rating_feedback}"</span>}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            {selectedTicket.status === 'OPEN' && (
                              <button 
                                onClick={() => handleRequestTicketRating(selectedTicket.id)}
                                className="btn btn-amber btn-sm"
                                style={{ borderRadius: '999px', fontSize: '0.78rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}
                              >
                                <Star size={14} /> Ask User to Rate & Close
                              </button>
                            )}

                            <button 
                              onClick={() => handleToggleTicketStatus(selectedTicket.id, selectedTicket.status === 'OPEN' ? 'RESOLVED' : 'OPEN')}
                              className={`btn btn-sm ${selectedTicket.status === 'OPEN' ? 'btn-success' : 'btn-secondary'}`}
                              style={{ borderRadius: '999px', fontSize: '0.78rem', fontWeight: 700, whiteSpace: 'nowrap' }}
                            >
                              {selectedTicket.status === 'OPEN' ? 'Mark Resolved ✓' : 'Reopen Ticket'}
                            </button>

                            <button 
                              onClick={(e) => handleDeleteTicket(selectedTicket.id, e)}
                              className="btn btn-danger btn-sm"
                              style={{ borderRadius: '999px', fontSize: '0.78rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}
                              title="Delete Ticket & Messages permanently"
                            >
                              <Trash2 size={14} /> Delete Chat
                            </button>
                          </div>
                        </div>

                        {/* Messages Stream Container */}
                        <div style={{
                          flex: 1,
                          overflowY: 'auto',
                          padding: '20px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '14px',
                          background: 'var(--bg-main)'
                        }}>
                          {ticketMessages.map((msg) => {
                            const isAdmin = msg.sender_type === 'ADMIN';
                            return (
                              <div 
                                key={msg.id}
                                style={{
                                  alignSelf: isAdmin ? 'flex-end' : 'flex-start',
                                  maxWidth: '82%',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: isAdmin ? 'flex-end' : 'flex-start'
                                }}
                              >
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <strong>{msg.sender_name}</strong>
                                  <span>•</span>
                                  <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                </div>

                                <div style={{
                                  padding: '12px 16px',
                                  borderRadius: '16px',
                                  fontSize: '0.9rem',
                                  lineHeight: '1.45',
                                  wordBreak: 'break-word',
                                  background: isAdmin 
                                    ? 'linear-gradient(135deg, #4338ca 0%, #0284c7 100%)' 
                                    : 'var(--bg-card)',
                                  color: isAdmin ? '#ffffff' : 'var(--text-main)',
                                  border: isAdmin ? 'none' : '1px solid var(--border-glass)',
                                  borderBottomRightRadius: isAdmin ? '2px' : '16px',
                                  borderBottomLeftRadius: isAdmin ? '16px' : '2px',
                                  boxShadow: isAdmin ? '0 4px 14px rgba(67, 56, 202, 0.3)' : 'none'
                                }}>
                                  {msg.message}
                                </div>
                              </div>
                            );
                          })}
                          <div ref={messagesEndRef} />
                        </div>

                        {/* Reply Input Controls Bar */}
                        <form 
                          onSubmit={handleSendAdminReply} 
                          style={{ 
                            padding: '14px 16px', 
                            background: 'var(--bg-card)', 
                            borderTop: '1px solid var(--border-glass)', 
                            display: 'flex', 
                            gap: '10px' 
                          }}
                        >
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Type CS Moderator reply to user..."
                            value={adminReplyText}
                            onChange={(e) => setAdminReplyText(e.target.value)}
                            style={{ borderRadius: '999px', flex: 1 }}
                          />
                          <button 
                            type="submit" 
                            className="btn btn-primary"
                            style={{ borderRadius: '999px', padding: '8px 22px', fontWeight: 800 }}
                            disabled={sendingReply || !adminReplyText.trim()}
                          >
                            <Send size={16} /> Reply
                          </button>
                        </form>
                      </>
                    ) : (
                      <div style={{ padding: '80px 20px', textAlign: 'center', color: 'var(--text-muted)', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                        <Headphones size={48} color="#0284c7" style={{ marginBottom: '14px' }} />
                        <h3 style={{ fontSize: '1.2rem', color: 'var(--text-main)' }}>Select a Support Ticket</h3>
                        <p style={{ fontSize: '0.88rem', marginTop: '6px', maxWidth: '360px' }}>
                          Click any ticket from the left queue to inspect user messages and reply in real-time
                        </p>
                      </div>
                    )}
                  </div>

                </div>
              </div>
            );
          })()}

          {/* BLOG MANAGER TAB */}
          {activeTab === 'blog' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <BookOpen size={24} color="var(--primary)" /> Blog & Content Manager
                  </h2>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Monitor community articles, published blog posts, and inspect live user views
                  </p>
                </div>

                <Link 
                  to="/admin/blog/create"
                  className="btn btn-amber btn-sm"
                  style={{ borderRadius: '999px', padding: '8px 20px', fontWeight: 700 }}
                >
                  <Plus size={16} /> Create Admin Blog Post
                </Link>
              </div>

              {/* Blog Metrics Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '28px' }}>
                <div className="glass-panel" style={{ padding: '18px' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 600 }}>Total Articles</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)' }}>{blogPosts.length}</div>
                </div>

                <div className="glass-panel" style={{ padding: '18px' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 600 }}>Total Article Views</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--secondary)' }}>{totalBlogViews}</div>
                </div>

                <div className="glass-panel" style={{ padding: '18px' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 600 }}>Total Reactions</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10b981' }}>{totalReactions}</div>
                </div>
              </div>

              {/* CCTV LIVE USER VIEW FEED MONITOR WINDOW */}
              <div className="glass-panel cctv-desktop-only" style={{
                padding: '0',
                borderRadius: '20px',
                marginBottom: '32px',
                border: '1px solid rgba(245, 158, 11, 0.4)',
                overflow: 'hidden',
                boxShadow: '0 8px 30px rgba(0, 0, 0, 0.25)'
              }}>
                {/* CCTV Top Monitor Header Bar */}
                <div style={{
                  background: 'linear-gradient(135deg, #111827 0%, #1f2937 100%)',
                  padding: '14px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      background: '#ef4444',
                      boxShadow: '0 0 10px #ef4444',
                      animation: 'pulse 1.5s infinite'
                    }} />
                    <span style={{ color: '#fff', fontWeight: 800, fontSize: '0.9rem', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Tv size={16} color="#f59e0b" /> CCTV LIVE USER VIEW FEED (CLIENT HOME BLOG MONITOR)
                    </span>
                  </div>

                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    color: '#10b981',
                    background: 'rgba(16, 185, 129, 0.15)',
                    padding: '3px 10px',
                    borderRadius: '999px',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    letterSpacing: '0.04em'
                  }}>
                    ● REAL-TIME FEED
                  </span>
                </div>

                {/* CCTV Live Feed Viewing Area (Full Width) */}
                <div style={{
                  background: 'var(--bg-main)',
                  padding: '24px',
                  maxHeight: '480px',
                  overflowY: 'auto'
                }}>
                  <div style={{ width: '100%', background: 'var(--bg-main)' }}>
                    {/* Simulated Client User Home Blog Glass Banner */}
                    <div className="glass-panel" style={{
                      padding: '18px 20px',
                      borderRadius: '16px',
                      marginBottom: '20px',
                      background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(6, 182, 212, 0.05) 100%)',
                      border: '1px solid var(--border-glass)'
                    }}>
                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '3px 10px',
                        borderRadius: '999px',
                        background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.18) 0%, rgba(6, 182, 212, 0.18) 100%)',
                        color: 'var(--primary)',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        marginBottom: '8px'
                      }}>
                        <Sparkles size={12} color="var(--primary)" /> Community Portal
                      </div>

                      <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                        Latest Community <span style={{ color: '#06b6d4' }}>News & Guides</span>
                      </h3>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: '4px 0 0 0' }}>
                        Explore platform updates, trading insights, and articles
                      </p>
                    </div>

                    {/* Live Cards Stream Grid */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                      gap: '16px'
                    }}>
                      {blogPosts.map((p) => (
                        <div key={p.id} className="glass-panel" style={{ padding: '14px', borderRadius: '14px' }}>
                          {p.cover_image && (
                            <div style={{ height: '110px', borderRadius: '10px', overflow: 'hidden', marginBottom: '10px' }}>
                              <img src={p.cover_image} alt={p.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            </div>
                          )}

                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
                            <span>by <strong>{p.author_username || 'eTaka'}</strong></span>
                            <span>👁️ {p.views || 0}</span>
                          </div>

                          <h4 style={{ fontSize: '0.98rem', fontWeight: 800, margin: '0 0 6px 0', color: 'var(--text-main)' }}>{p.title}</h4>
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 10px 0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {p.summary}
                          </p>

                          <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700 }}>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <span>❤️ {p.likes_count || 0}</span>
                              <span>🔥 {p.fire_count || 0}</span>
                              <span>🚀 {p.rocket_count || 0}</span>
                            </div>
                            <Link to={`/admin/blog/post/${p.id}`} style={{ color: '#f59e0b', textDecoration: 'none' }}>Preview Page →</Link>
                          </div>
                        </div>
                      ))}
                    </div>

                  </div>
                </div>
              </div>

              {/* Articles Table Directory */}
              <div className="glass-panel" style={{ padding: '16px' }}>
                <div style={{ fontWeight: 800, fontSize: '1.1rem', marginBottom: '14px', color: 'var(--text-main)' }}>
                  Blog Posts Database Directory
                </div>

                {/* Desktop Table View */}
                <div className="table-container desktop-table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Title</th>
                        <th>Author</th>
                        <th>Views</th>
                        <th>Reactions</th>
                        <th>Created Date</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {blogPosts.map((p) => (
                        <tr key={p.id} className="table-row">
                          <td style={{ fontWeight: 700 }}>#{p.id}</td>
                          <td style={{ fontWeight: 700, color: 'var(--text-main)', maxWidth: '280px' }}>{p.title}</td>
                          <td style={{ fontWeight: 600, color: 'var(--secondary)' }}>{p.author_username || 'Admin'}</td>
                          <td style={{ color: 'var(--text-muted)' }}>{p.views || 0}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px', fontSize: '0.78rem', fontWeight: 600 }}>
                              <span>❤️ {p.likes_count || 0}</span>
                              <span>🔥 {p.fire_count || 0}</span>
                              <span>🚀 {p.rocket_count || 0}</span>
                            </div>
                          </td>
                          <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                            {new Date(p.created_at).toLocaleDateString()}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <Link 
                                to={`/admin/blog/post/${p.id}`}
                                className="btn btn-sm btn-secondary" 
                                style={{ borderRadius: '6px' }}
                              >
                                <Eye size={13} /> View Page
                              </Link>
                              <Link 
                                to={`/admin/blog/edit/${p.id}`}
                                className="btn btn-sm btn-amber" 
                                style={{ borderRadius: '6px' }}
                              >
                                <Edit3 size={13} /> Edit
                              </Link>
                              <button 
                                onClick={() => handleDeletePost(p.id)}
                                className="btn btn-sm btn-danger" 
                                style={{ borderRadius: '6px' }}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards View */}
                <div className="mobile-card-list">
                  {blogPosts.map((p) => (
                    <div key={p.id} className="mobile-data-card glass-panel">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text-main)' }}>#{p.id} — {p.title}</span>
                        <span className="badge badge-settled">{p.author_username || 'Admin'}</span>
                      </div>

                      <div style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-glass)', padding: '10px', borderRadius: '8px', fontSize: '0.85rem' }}>
                        <div>Views: <strong>{p.views || 0}</strong></div>
                        <div style={{ display: 'flex', gap: '10px', marginTop: '4px', fontSize: '0.8rem' }}>
                          <span>❤️ {p.likes_count || 0}</span>
                          <span>🔥 {p.fire_count || 0}</span>
                          <span>🚀 {p.rocket_count || 0}</span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px' }}>
                        <Link to={`/admin/blog/post/${p.id}`} className="btn btn-secondary btn-sm" style={{ flex: 1, borderRadius: '8px', justifyContent: 'center' }}>
                          <Eye size={14} /> View
                        </Link>
                        <Link to={`/admin/blog/edit/${p.id}`} className="btn btn-amber btn-sm" style={{ flex: 1, borderRadius: '8px', justifyContent: 'center' }}>
                          <Edit3 size={14} /> Edit
                        </Link>
                        <button onClick={() => handleDeletePost(p.id)} className="btn btn-danger btn-sm" style={{ borderRadius: '8px' }}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

              </div>
            </div>
          )}

          {/* NOTIFICATIONS & APPEALS SIDE TAB */}
          {activeTab === 'notifications' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Bell size={24} color="#ef4444" /> Alerts & Appeals Notification Log
                  </h2>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Manage real-time dispute alerts, active logs, and archived notifications
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  {visibleSupportTickets.length > 0 && (
                    <button
                      onClick={handleClearAllSupportNotifs}
                      className="btn btn-secondary btn-sm"
                      style={{ borderRadius: '999px', fontSize: '0.78rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#ef4444' }}
                    >
                      <Trash2 size={13} /> Clear All Support Logs
                    </button>
                  )}
                  <span className="badge badge-cancelled" style={{ fontSize: '0.85rem', padding: '6px 14px' }}>
                    {activeAppealedOrders.length} Active
                  </span>
                  <span className="badge badge-pending" style={{ fontSize: '0.85rem', padding: '6px 14px' }}>
                    {archivedAppealedOrders.length} Archived
                  </span>
                </div>
              </div>

              {/* Sub-Tab Navigation Bar */}
              <div style={{ display: 'flex', gap: '10px', marginBottom: '24px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px', flexWrap: 'wrap' }}>
                <button 
                  onClick={() => setNotificationSubTab('all')}
                  className={`btn btn-sm ${notificationSubTab === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ borderRadius: '999px', padding: '6px 18px', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Bell size={14} /> All Real-Time Alerts ({activeAppealedOrders.length + openSupportCount + allOrderNotifications.length})
                </button>

                <button 
                  onClick={() => setNotificationSubTab('new_orders')}
                  className={`btn btn-sm ${notificationSubTab === 'new_orders' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ borderRadius: '999px', padding: '6px 18px', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <ShoppingBag size={14} /> New Orders Placed ({allOrderNotifications.length})
                </button>

                <button 
                  onClick={() => setNotificationSubTab('support')}
                  className={`btn btn-sm ${notificationSubTab === 'support' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ borderRadius: '999px', padding: '6px 18px', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Headphones size={14} /> Support Tickets ({openSupportCount})
                </button>

                <button 
                  onClick={() => setNotificationSubTab('active')}
                  className={`btn btn-sm ${notificationSubTab === 'active' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ borderRadius: '999px', padding: '6px 18px', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <ShieldAlert size={14} /> Trade Appeals ({activeAppealedOrders.length})
                </button>

                <button 
                  onClick={() => setNotificationSubTab('archived')}
                  className={`btn btn-sm ${notificationSubTab === 'archived' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ borderRadius: '999px', padding: '6px 18px', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Archive size={14} /> Archived Appeals ({archivedAppealedOrders.length})
                </button>
              </div>

              {notificationSubTab === 'all' ? (
                (visibleSupportTickets.length === 0 && activeAppealedOrders.length === 0 && allOrderNotifications.length === 0) ? (
                  <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <ShieldCheck size={44} color="#10b981" style={{ marginBottom: '12px' }} />
                    <h3>No Active Alerts</h3>
                    <p style={{ fontSize: '0.9rem', marginTop: '4px' }}>All platform alerts and support tickets are handled.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {/* New Orders Placed Section */}
                    {allOrderNotifications.length > 0 && (
                      <div style={{ marginBottom: '10px' }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <ShoppingBag size={15} /> New Orders Placed ({allOrderNotifications.length})
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {allOrderNotifications.map((ord, idx) => (
                            <div
                              key={`no_${ord.id}_${idx}`}
                              className="glass-panel"
                              style={{
                                padding: '16px 20px',
                                borderLeft: ord.order_type === 'P2P' ? '4px solid #6366f1' : '4px solid #06b6d4',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '16px'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: '280px' }}>
                                <div style={{
                                  width: '42px',
                                  height: '42px',
                                  borderRadius: '10px',
                                  background: ord.order_type === 'P2P' ? 'rgba(99, 102, 241, 0.15)' : 'rgba(6, 182, 212, 0.15)',
                                  border: ord.order_type === 'P2P' ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid rgba(6, 182, 212, 0.3)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0
                                }}>
                                  <ShoppingBag size={22} color={ord.order_type === 'P2P' ? '#6366f1' : '#06b6d4'} />
                                </div>

                                <div>
                                  <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                    <span>New Order {ord.universal_id || `#${ord.id}`}</span>
                                    <span style={{ color: 'var(--text-dim)' }}>•</span>
                                    <span className={`badge ${ord.order_type === 'P2P' ? 'badge-buy' : 'badge-sent'}`} style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
                                      {ord.order_type === 'P2P' ? '👥 P2P Trade' : '⚡ Instant Exchange'}
                                    </span>
                                    <span style={{ color: '#10b981', fontWeight: 700 }}>${(ord.amount * ord.price).toFixed(2)}</span>
                                  </div>

                                  <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                                    Placed by User: <strong style={{ color: 'var(--text-main)' }}>{ord.username || 'User'}</strong> | Amount: <strong>{ord.amount}</strong> @ <strong>${ord.price}</strong>
                                  </div>
                                </div>
                              </div>

                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px', marginLeft: 'auto' }}>
                                <span style={{ fontSize: '0.76rem', color: 'var(--text-dim)', fontWeight: 600 }}>
                                  {new Date(ord.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <Link
                                    to={`/admin/orders/${ord.universal_id || ord.id}`}
                                    className="btn btn-primary btn-sm"
                                    style={{ borderRadius: '999px', padding: '6px 16px', fontWeight: 800, fontSize: '0.78rem', whiteSpace: 'nowrap' }}
                                  >
                                    Inspect Room →
                                  </Link>
                                  <button
                                    onClick={() => setNewOrderNotifications(prev => prev.filter((_, i) => i !== idx))}
                                    className="btn btn-secondary btn-sm"
                                    style={{ borderRadius: '999px', padding: '6px 10px', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)' }}
                                    title="Dismiss notification"
                                  >
                                    <X size={13} /> Dismiss
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Support Tickets Section */}
                    {visibleSupportTickets.length > 0 && (
                      <div style={{ marginBottom: '10px' }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Headphones size={15} /> Customer Support Alerts ({openSupportCount} Open)
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {visibleSupportTickets.map(t => (
                            <div
                              key={`st_${t.id}`}
                              className="glass-panel"
                              style={{
                                padding: '16px 20px',
                                borderLeft: t.status === 'OPEN' ? '4px solid #0284c7' : '4px solid #10b981',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '16px'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: '280px' }}>
                                <div style={{
                                  width: '42px',
                                  height: '42px',
                                  borderRadius: '10px',
                                  background: t.status === 'OPEN' ? 'rgba(2, 132, 199, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                                  border: t.status === 'OPEN' ? '1px solid rgba(2, 132, 199, 0.3)' : '1px solid rgba(16, 185, 129, 0.3)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0
                                }}>
                                  <Headphones size={22} color={t.status === 'OPEN' ? '#0284c7' : '#10b981'} />
                                </div>

                                <div>
                                  <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                    <span>Support Ticket {t.universal_id || `CS-${t.id}`}</span>
                                    <span style={{ color: 'var(--text-dim)' }}>•</span>
                                    <span style={{ color: '#0284c7', fontWeight: 700 }}>User: {t.username}</span>
                                    <span className={`badge ${t.status === 'OPEN' ? 'badge-pending' : 'badge-settled'}`} style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
                                      {t.status}
                                    </span>
                                  </div>

                                  <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                                    Subject: <strong style={{ color: 'var(--text-main)' }}>{t.subject || 'Customer Support Inquiry'}</strong>
                                    {t.last_message && <span> — "{t.last_message}"</span>}
                                  </div>
                                </div>
                              </div>

                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px', marginLeft: 'auto' }}>
                                <span style={{ fontSize: '0.76rem', color: 'var(--text-dim)', fontWeight: 600 }}>
                                  {new Date(t.updated_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                                </span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <button
                                    onClick={() => {
                                      setActiveTab('support');
                                      setSelectedTicket(t);
                                      fetchTicketMessages(t.id);
                                    }}
                                    className="btn btn-primary btn-sm"
                                    style={{ borderRadius: '999px', padding: '6px 16px', fontWeight: 800, fontSize: '0.78rem', whiteSpace: 'nowrap' }}
                                  >
                                    Open Console →
                                  </button>
                                  <button
                                    onClick={(e) => handleClearSingleSupportNotif(t.id, e)}
                                    className="btn btn-secondary btn-sm"
                                    style={{ borderRadius: '999px', padding: '6px 10px', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#ef4444' }}
                                    title="Clear notification from log"
                                  >
                                    <Trash2 size={13} /> Clear
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )
              ) : notificationSubTab === 'new_orders' ? (
                allOrderNotifications.length === 0 ? (
                  <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <ShoppingBag size={44} color="#10b981" style={{ marginBottom: '12px' }} />
                    <h3>No New Order Alerts</h3>
                    <p style={{ fontSize: '0.9rem', marginTop: '4px' }}>When users place new P2P trades or exchange orders, real-time alerts will appear here.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {allOrderNotifications.map((ord, idx) => (
                      <div
                        key={`no_${ord.id}_${idx}`}
                        className="glass-panel"
                        style={{
                          padding: '16px 20px',
                          borderLeft: ord.order_type === 'P2P' ? '4px solid #6366f1' : '4px solid #06b6d4',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '16px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: '280px' }}>
                          <div style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '10px',
                            background: ord.order_type === 'P2P' ? 'rgba(99, 102, 241, 0.15)' : 'rgba(6, 182, 212, 0.15)',
                            border: ord.order_type === 'P2P' ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid rgba(6, 182, 212, 0.3)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}>
                            <ShoppingBag size={22} color={ord.order_type === 'P2P' ? '#6366f1' : '#06b6d4'} />
                          </div>

                          <div>
                            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span>New Order {ord.universal_id || `#${ord.id}`}</span>
                              <span style={{ color: 'var(--text-dim)' }}>•</span>
                              <span className={`badge ${ord.order_type === 'P2P' ? 'badge-buy' : 'badge-sent'}`} style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
                                {ord.order_type === 'P2P' ? '👥 P2P Trade' : '⚡ Instant Exchange'}
                              </span>
                              <span style={{ color: '#10b981', fontWeight: 700 }}>${(ord.amount * ord.price).toFixed(2)}</span>
                            </div>

                            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                              Placed by User: <strong style={{ color: 'var(--text-main)' }}>{ord.username || 'User'}</strong> | Amount: <strong>{ord.amount}</strong> @ <strong>${ord.price}</strong>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px', marginLeft: 'auto' }}>
                          <span style={{ fontSize: '0.76rem', color: 'var(--text-dim)', fontWeight: 600 }}>
                            {new Date(ord.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Link
                              to={`/admin/orders/${ord.universal_id || ord.id}`}
                              className="btn btn-primary btn-sm"
                              style={{ borderRadius: '999px', padding: '6px 16px', fontWeight: 800, fontSize: '0.78rem', whiteSpace: 'nowrap' }}
                            >
                              Inspect Room →
                            </Link>
                            <button
                              onClick={() => setNewOrderNotifications(prev => prev.filter((_, i) => i !== idx))}
                              className="btn btn-secondary btn-sm"
                              style={{ borderRadius: '999px', padding: '6px 10px', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)' }}
                              title="Dismiss notification"
                            >
                              <X size={13} /> Dismiss
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : notificationSubTab === 'support' ? (
                visibleSupportTickets.length === 0 ? (
                  <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <Headphones size={44} color="#0284c7" style={{ marginBottom: '12px' }} />
                    <h3>No Support Ticket Alerts</h3>
                    <p style={{ fontSize: '0.9rem', marginTop: '4px' }}>All support ticket notifications are cleared or empty.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {visibleSupportTickets.map(t => (
                      <div
                        key={t.id}
                        className="glass-panel"
                        style={{
                          padding: '16px 20px',
                          borderLeft: t.status === 'OPEN' ? '4px solid #0284c7' : '4px solid #10b981',
                          display: 'flex',
                          justify: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '16px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: '280px' }}>
                          <div style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '10px',
                            background: t.status === 'OPEN' ? 'rgba(2, 132, 199, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                            border: t.status === 'OPEN' ? '1px solid rgba(2, 132, 199, 0.3)' : '1px solid rgba(16, 185, 129, 0.3)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}>
                            <Headphones size={22} color={t.status === 'OPEN' ? '#0284c7' : '#10b981'} />
                          </div>

                          <div>
                            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span>Support Ticket {t.universal_id || `CS-${t.id}`}</span>
                              <span style={{ color: 'var(--text-dim)' }}>•</span>
                              <span style={{ color: '#0284c7', fontWeight: 700 }}>User: {t.username}</span>
                              <span className={`badge ${t.status === 'OPEN' ? 'badge-pending' : 'badge-settled'}`} style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
                                {t.status}
                              </span>
                            </div>

                            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                              Subject: <strong style={{ color: 'var(--text-main)' }}>{t.subject || 'Customer Support Inquiry'}</strong>
                              {t.last_message && <span> — "{t.last_message}"</span>}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px', marginLeft: 'auto' }}>
                          <span style={{ fontSize: '0.76rem', color: 'var(--text-dim)', fontWeight: 600 }}>
                            {new Date(t.updated_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <button
                              onClick={() => {
                                setActiveTab('support');
                                setSelectedTicket(t);
                                fetchTicketMessages(t.id);
                              }}
                              className="btn btn-primary btn-sm"
                              style={{ borderRadius: '999px', padding: '6px 16px', fontWeight: 800, fontSize: '0.78rem', whiteSpace: 'nowrap' }}
                            >
                              Open Console →
                            </button>
                            <button
                              onClick={(e) => handleClearSingleSupportNotif(t.id, e)}
                              className="btn btn-secondary btn-sm"
                              style={{ borderRadius: '999px', padding: '6px 10px', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#ef4444' }}
                              title="Clear notification from log"
                            >
                              <Trash2 size={13} /> Clear
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : Object.keys(groupedAppeals).length === 0 ? (
                <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  {notificationSubTab === 'active' ? (
                    <>
                      <ShieldCheck size={44} color="#10b981" style={{ marginBottom: '12px' }} />
                      <h3>No Active Trade Appeals</h3>
                      <p style={{ fontSize: '0.9rem', marginTop: '4px' }}>All user dispute notifications are currently handled or archived in the folder.</p>
                    </>
                  ) : (
                    <>
                      <Archive size={44} color="var(--text-muted)" style={{ marginBottom: '12px' }} />
                      <h3>Archived Folder is Empty</h3>
                      <p style={{ fontSize: '0.9rem', marginTop: '4px' }}>No notifications have been archived yet.</p>
                    </>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  {Object.entries(groupedAppeals).map(([dateLabel, orders]) => (
                    <div key={dateLabel}>
                      {/* Date Header Separator */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        marginBottom: '12px',
                        color: 'var(--text-muted)',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em'
                      }}>
                        <Calendar size={15} color="#f59e0b" />
                        <span>{dateLabel}</span>
                        <div style={{ flex: 1, height: '1px', background: 'var(--border-glass)' }} />
                      </div>

                      {/* Cards List for this Date */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {orders.map((order) => {
                          const totalVal = order.amount * order.price;
                          let dateStr = order.updated_at || order.created_at;
                          if (dateStr && typeof dateStr === 'string' && !dateStr.endsWith('Z') && !dateStr.includes('T')) {
                            dateStr = dateStr.replace(' ', 'T') + 'Z';
                          }
                          const formattedTime = new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                          const isArchived = archivedIds.includes(order.id);
                          const displayUid = order.universal_id || `#${order.id}`;

                          return (
                            <div 
                              key={order.id} 
                              className="glass-panel"
                              style={{
                                padding: '18px 20px',
                                borderLeft: isArchived ? '4px solid #9ca3af' : '4px solid #ef4444',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '16px'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
                                <div style={{
                                  width: '42px',
                                  height: '42px',
                                  borderRadius: '10px',
                                  background: isArchived ? 'var(--bg-glass)' : 'rgba(239, 68, 68, 0.15)',
                                  border: isArchived ? '1px solid var(--border-glass)' : '1px solid rgba(239, 68, 68, 0.3)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0
                                }}>
                                  {isArchived ? (
                                    <Archive size={20} color="var(--text-muted)" />
                                  ) : (
                                    <AlertTriangle size={22} color="#ef4444" />
                                  )}
                                </div>

                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>
                                      Order {displayUid} — Dispute Appeal
                                    </h4>
                                    <OrderBadge status={order.status} />
                                  </div>

                                  <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                                    Buyer: <strong style={{ color: 'var(--secondary)' }}>{order.buyer_username || 'User'}</strong> | Seller: <strong style={{ color: '#10b981' }}>{order.seller_username || 'User'}</strong> | Total: <strong style={{ color: '#10b981' }}>${totalVal.toFixed(2)}</strong>
                                  </div>

                                  <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <Clock size={12} /> Time: {formattedTime}
                                  </div>
                                </div>
                              </div>

                              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                {isArchived ? (
                                  <button 
                                    onClick={() => handleUnarchiveNotification(order.id)}
                                    className="btn btn-secondary btn-sm"
                                    style={{ borderColor: 'rgba(16, 185, 129, 0.5)', color: '#10b981', fontWeight: 700, borderRadius: '8px' }}
                                  >
                                    <RotateCcw size={14} /> Restore to Active Log
                                  </button>
                                ) : (
                                  <button 
                                    onClick={() => handleArchiveNotification(order.id)}
                                    className="btn btn-secondary btn-sm"
                                    style={{ fontWeight: 600, borderRadius: '8px' }}
                                  >
                                    <Archive size={14} /> Archive
                                  </button>
                                )}

                                <Link 
                                  to={`/admin/orders/${order.universal_id || order.id}`} 
                                  className="btn btn-amber btn-sm" 
                                  style={{ borderRadius: '8px', fontWeight: 700 }}
                                >
                                  Inspect Admin Room <ExternalLink size={14} />
                                </Link>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* OFFERS DIRECTORY TAB */}
          {activeTab === 'offers' && (
            <div>
              <h2 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '20px', color: 'var(--text-main)' }}>Market Offers Directory</h2>
              
              <div className="glass-panel" style={{ padding: '16px' }}>
                {/* Desktop Table */}
                <div className="table-container desktop-table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Offer ID</th>
                        <th>Creator</th>
                        <th>Type</th>
                        <th>Amount</th>
                        <th>Price / Unit</th>
                        <th>Payment Method</th>
                        <th>Status</th>
                        <th>Inspector Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data && data.offers && data.offers.map((offer) => (
                        <tr key={offer.id} className="table-row">
                          <td style={{ fontWeight: 700 }}>#{offer.id}</td>
                          <td style={{ fontWeight: 600 }}>{offer.username}</td>
                          <td><span className={`badge ${offer.type === 'BUY' ? 'badge-buy' : 'badge-sell'}`}>{offer.type}</span></td>
                          <td style={{ fontWeight: 600 }}>{offer.amount}</td>
                          <td>${offer.price.toFixed(2)}</td>
                          <td>{offer.payment_method}</td>
                          <td>
                            <span className={`badge ${
                              offer.status === 'ACTIVE' ? 'badge-active' : 
                              offer.status === 'IN_TRADE' ? 'badge-sent' : 
                              offer.status === 'COMPLETED' ? 'badge-settled' : 'badge-inactive'
                            }`}>
                              {offer.status === 'IN_TRADE' ? 'IN TRADE' : offer.status}
                            </span>
                          </td>
                          <td>
                            <button 
                              onClick={() => setSelectedOfferId(offer.id)} 
                              className="btn btn-sm btn-primary"
                              style={{ borderRadius: '8px' }}
                            >
                              <Eye size={14} /> View Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card ListView */}
                <div className="mobile-card-list">
                  {data && data.offers && data.offers.map((offer) => (
                    <div key={offer.id} className="mobile-data-card glass-panel">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-main)' }}>#{offer.id}</span>
                          <span className={`badge ${offer.type === 'BUY' ? 'badge-buy' : 'badge-sell'}`}>{offer.type}</span>
                        </div>
                        <span className={`badge ${
                          offer.status === 'ACTIVE' ? 'badge-active' : 
                          offer.status === 'IN_TRADE' ? 'badge-sent' : 
                          offer.status === 'COMPLETED' ? 'badge-settled' : 'badge-inactive'
                        }`}>
                          {offer.status === 'IN_TRADE' ? 'IN TRADE' : offer.status}
                        </span>
                      </div>

                      <div style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-glass)', padding: '10px', borderRadius: '8px', fontSize: '0.85rem' }}>
                        <div>Creator: <strong>{offer.username}</strong></div>
                        <div>Amount: <strong>{offer.amount} Units</strong> @ <strong>${offer.price.toFixed(2)}</strong></div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '2px' }}>Payment: {offer.payment_method}</div>
                      </div>

                      <button onClick={() => setSelectedOfferId(offer.id)} className="btn btn-primary btn-sm" style={{ width: '100%', justifyContent: 'center', borderRadius: '8px' }}>
                        <Eye size={14} /> View Details
                      </button>
                    </div>
                  ))}
                </div>

              </div>
            </div>
          )}

          {/* ORDERS & ROOMS MANAGEMENT TAB */}
          {activeTab === 'orders' && (() => {
            const allOrdersList = data?.orders || [];
            const typeFilteredOrders = allOrdersList.filter(o => {
              if (ordersSubTab === 'p2p') return o.order_type === 'P2P';
              if (ordersSubTab === 'exchange') return o.order_type === 'EXCHANGE';
              return true;
            });

            const activeOrdersCount = typeFilteredOrders.filter(o => ['PENDING', 'PAYMENT_SENT', 'PAYMENT_CONFIRMED', 'IN_APPEAL'].includes(o.status)).length;
            const settledExecutedCount = typeFilteredOrders.filter(o => ['SETTLED', 'EXECUTED'].includes(o.status)).length;
            const cancelledCount = typeFilteredOrders.filter(o => o.status === 'CANCELLED').length;

            const finalFilteredOrders = typeFilteredOrders.filter(o => {
              if (ordersStatusFilter === 'ACTIVE') return ['PENDING', 'PAYMENT_SENT', 'PAYMENT_CONFIRMED', 'IN_APPEAL'].includes(o.status);
              if (ordersStatusFilter === 'SETTLED_EXECUTED') return ['SETTLED', 'EXECUTED'].includes(o.status);
              if (ordersStatusFilter === 'CANCELLED') return o.status === 'CANCELLED';
              return true;
            });

            return (
              <div className="animate-fade-in">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
                      <ShoppingBag size={26} color="#06b6d4" /> Orders & Trade Rooms
                    </h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px', margin: 0 }}>
                      Separate and manage P2P escrow trade rooms vs. automated system exchange orders
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <span className="badge badge-buy" style={{ fontSize: '0.82rem', padding: '6px 12px' }}>
                      👥 {allOrdersList.filter(o => o.order_type === 'P2P').length} P2P Rooms
                    </span>
                    <span className="badge badge-sent" style={{ fontSize: '0.82rem', padding: '6px 12px' }}>
                      ⚡ {allOrdersList.filter(o => o.order_type === 'EXCHANGE').length} Exchange Orders
                    </span>
                  </div>
                </div>

                {/* Sub-Tab Navigation Bar to Separate P2P vs Exchange */}
                <div style={{ display: 'flex', gap: '10px', marginBottom: '14px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px', flexWrap: 'wrap' }}>
                  <button 
                    onClick={() => { setOrdersSubTab('all'); setOrdersStatusFilter('ALL'); }}
                    className={`btn btn-sm ${ordersSubTab === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ borderRadius: '999px', padding: '6px 18px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <ShoppingBag size={14} /> All Orders ({allOrdersList.length})
                  </button>

                  <button 
                    onClick={() => { setOrdersSubTab('p2p'); setOrdersStatusFilter('ALL'); }}
                    className={`btn btn-sm ${ordersSubTab === 'p2p' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ borderRadius: '999px', padding: '6px 18px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Users size={14} /> 👥 P2P Trade Rooms ({allOrdersList.filter(o => o.order_type === 'P2P').length})
                  </button>

                  <button 
                    onClick={() => { setOrdersSubTab('exchange'); setOrdersStatusFilter('ALL'); }}
                    className={`btn btn-sm ${ordersSubTab === 'exchange' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ borderRadius: '999px', padding: '6px 18px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <ArrowLeftRight size={14} /> ⚡ Instant Exchange ({allOrdersList.filter(o => o.order_type === 'EXCHANGE').length})
                  </button>
                </div>

                {/* Secondary Status Filter Bar to Separate Settled/Executed vs Active */}
                <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginRight: '4px' }}>
                    Status Filter:
                  </span>

                  <button 
                    onClick={() => setOrdersStatusFilter('ALL')}
                    className={`btn btn-sm ${ordersStatusFilter === 'ALL' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ borderRadius: '999px', padding: '3px 14px', fontSize: '0.78rem' }}
                  >
                    All ({typeFilteredOrders.length})
                  </button>

                  <button 
                    onClick={() => setOrdersStatusFilter('ACTIVE')}
                    className={`btn btn-sm ${ordersStatusFilter === 'ACTIVE' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ borderRadius: '999px', padding: '3px 14px', fontSize: '0.78rem' }}
                  >
                    ⏳ Active / In-Progress ({activeOrdersCount})
                  </button>

                  <button 
                    onClick={() => setOrdersStatusFilter('SETTLED_EXECUTED')}
                    className={`btn btn-sm ${ordersStatusFilter === 'SETTLED_EXECUTED' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ 
                      borderRadius: '999px', 
                      padding: '3px 14px', 
                      fontSize: '0.78rem',
                      borderColor: ordersStatusFilter === 'SETTLED_EXECUTED' ? '#10b981' : 'rgba(16, 185, 129, 0.4)',
                      color: ordersStatusFilter === 'SETTLED_EXECUTED' ? '#fff' : '#10b981'
                    }}
                  >
                    {ordersSubTab === 'exchange' ? '⚡ Executed Orders' : ordersSubTab === 'p2p' ? '⚖️ Settled Rooms' : '✅ Settled & Executed'} ({settledExecutedCount})
                  </button>

                  {cancelledCount > 0 && (
                    <button 
                      onClick={() => setOrdersStatusFilter('CANCELLED')}
                      className={`btn btn-sm ${ordersStatusFilter === 'CANCELLED' ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ borderRadius: '999px', padding: '3px 14px', fontSize: '0.78rem' }}
                    >
                      🔴 Cancelled ({cancelledCount})
                    </button>
                  )}
                </div>

                <div className="glass-panel" style={{ padding: '16px' }}>
                  {finalFilteredOrders.length === 0 ? (
                    <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      <ShoppingBag size={40} color="var(--text-muted)" style={{ marginBottom: '10px' }} />
                      <h3>No Orders Found</h3>
                      <p style={{ fontSize: '0.88rem', marginTop: '4px' }}>No orders match your selected tab and status filter.</p>
                    </div>
                  ) : (
                    <>
                      {/* Desktop Table */}
                      <div className="table-container desktop-table-container">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>Universal Order ID</th>
                              <th>Type</th>
                              <th>Buyer</th>
                              <th>Seller</th>
                              <th>Total Value</th>
                              <th>Status</th>
                              <th>Change Status</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {finalFilteredOrders.map((o) => {
                              const displayUid = o.universal_id || `#${o.id}`;
                              return (
                                <tr key={o.id} className="table-row">
                                  <td style={{ fontWeight: 800, color: 'var(--secondary)' }}>{displayUid}</td>
                                  <td>
                                    <span className={`badge ${o.order_type === 'P2P' ? 'badge-buy' : 'badge-sent'}`}>
                                      {o.order_type === 'P2P' ? '👥 P2P ROOM' : '⚡ EXCHANGE'}
                                    </span>
                                  </td>
                                  <td>{o.buyer_username || 'System Exchange'}</td>
                                  <td>{o.seller_username || 'System Exchange'}</td>
                                  <td style={{ fontWeight: 700, color: '#10b981' }}>${(o.amount * o.price).toFixed(2)}</td>
                                  <td><OrderBadge status={o.status} /></td>
                                  <td>
                                    <select
                                      className="form-select"
                                      value={o.status}
                                      onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                                      style={{ padding: '4px 8px', fontSize: '0.8rem', minHeight: '34px' }}
                                    >
                                      {o.order_type === 'EXCHANGE' ? (
                                        <>
                                          <option value="PENDING">PENDING</option>
                                          <option value="PAYMENT_CONFIRMED">🟢 PAYMENT_CONFIRMED</option>
                                          <option value="EXECUTED">⚡ EXECUTED (Exchange Completed)</option>
                                          <option value="CANCELLED">🔴 CANCELLED</option>
                                        </>
                                      ) : (
                                        <>
                                          <option value="PENDING">PENDING</option>
                                          <option value="PAYMENT_SENT">PAYMENT_SENT</option>
                                          <option value="PAYMENT_CONFIRMED">🟢 PAYMENT_CONFIRMED</option>
                                          <option value="SETTLED">⚖️ SETTLED (Admin Settled)</option>
                                          <option value="IN_APPEAL">🚨 IN_APPEAL</option>
                                          <option value="CANCELLED">🔴 CANCELLED</option>
                                        </>
                                      )}
                                    </select>
                                  </td>
                                  <td>
                                    <Link to={`/admin/orders/${o.universal_id || o.id}`} className="btn btn-sm btn-amber" style={{ borderRadius: '8px' }}>
                                      {o.order_type === 'P2P' ? 'Admin Room' : 'View Details'} <ExternalLink size={12} />
                                    </Link>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile Card ListView */}
                      <div className="mobile-card-list">
                        {finalFilteredOrders.map((o) => {
                          const displayUid = o.universal_id || `#${o.id}`;
                          return (
                            <div key={o.id} className="mobile-data-card glass-panel">
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span className="badge badge-sent" style={{ fontSize: '0.78rem', padding: '4px 10px', letterSpacing: '0.02em' }}>
                                  {displayUid}
                                </span>

                                <div style={{ fontSize: '0.78rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span style={{ color: 'var(--text-main)', fontWeight: 700 }}>
                                    {o.order_type === 'P2P' ? '👥 P2P' : '⚡ EXCHANGE'}
                                  </span>
                                  <span style={{ color: 'var(--text-dim)' }}>•</span>
                                  <span style={{ color: getStatusColor(o.status), fontWeight: 700 }}>
                                    {getStatusText(o.status)}
                                  </span>
                                </div>
                              </div>

                              <div style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-glass)', padding: '10px', borderRadius: '8px', fontSize: '0.85rem' }}>
                                <div>Buyer: <strong>{o.buyer_username || 'System'}</strong> | Seller: <strong>{o.seller_username || 'System'}</strong></div>
                                <div style={{ color: '#10b981', fontWeight: 700, marginTop: '2px' }}>Total: ${(o.amount * o.price).toFixed(2)}</div>
                              </div>

                              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <select
                                  className="form-select"
                                  value={o.status}
                                  onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                                  style={{ padding: '4px 8px', fontSize: '0.8rem', minHeight: '38px', flex: 1 }}
                                >
                                  {o.order_type === 'EXCHANGE' ? (
                                    <>
                                      <option value="PENDING">PENDING</option>
                                      <option value="PAYMENT_CONFIRMED">🟢 PAYMENT_CONFIRMED</option>
                                      <option value="EXECUTED">⚡ EXECUTED (Exchange Completed)</option>
                                      <option value="CANCELLED">🔴 CANCELLED</option>
                                    </>
                                  ) : (
                                    <>
                                      <option value="PENDING">PENDING</option>
                                      <option value="PAYMENT_SENT">PAYMENT_SENT</option>
                                      <option value="PAYMENT_CONFIRMED">🟢 PAYMENT_CONFIRMED</option>
                                      <option value="SETTLED">⚖️ SETTLED (Admin Settled)</option>
                                      <option value="IN_APPEAL">🚨 IN_APPEAL</option>
                                      <option value="CANCELLED">🔴 CANCELLED</option>
                                    </>
                                  )}
                                </select>

                                <Link to={`/admin/orders/${o.universal_id || o.id}`} className="btn btn-amber btn-sm" style={{ minHeight: '38px', borderRadius: '8px' }}>
                                  {o.order_type === 'P2P' ? 'Room' : 'Details'} <ExternalLink size={12} />
                                </Link>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })()}

          {/* USERS DIRECTORY TAB */}
          {activeTab === 'users' && (() => {
            const usersList = data?.users || [];
            const totalPlatformVolume = usersList.reduce((sum, u) => sum + (u.total_volume || 0), 0);
            const totalPlatformOrders = usersList.reduce((sum, u) => sum + (u.total_orders || 0), 0);
            const totalActiveOffers = usersList.reduce((sum, u) => sum + (u.active_offers || 0), 0);

            return (
              <div className="animate-fade-in">
                {/* Header Title & Description */}
                <div style={{ marginBottom: '20px' }}>
                  <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
                    <Users size={26} color="var(--secondary)" /> User Directory & Performance Metrics
                  </h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px', margin: 0 }}>
                    Overview of all registered user accounts, order statistics, trading volumes, and support activity.
                  </p>
                </div>

                {/* Metric Summary Cards Grid */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '14px',
                  marginBottom: '24px'
                }}>
                  <div className="glass-panel" style={{ padding: '16px 20px', borderRadius: '14px' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Registered Users
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>
                      {usersList.length}
                    </div>
                  </div>

                  <div className="glass-panel" style={{ padding: '16px 20px', borderRadius: '14px' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Total Orders Traded
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#6366f1', marginTop: '4px' }}>
                      {totalPlatformOrders}
                    </div>
                  </div>

                  <div className="glass-panel" style={{ padding: '16px 20px', borderRadius: '14px' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Total Volume Traded
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#10b981', marginTop: '4px' }}>
                      ${totalPlatformVolume.toFixed(2)}
                    </div>
                  </div>

                  <div className="glass-panel" style={{ padding: '16px 20px', borderRadius: '14px' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Active P2P Offers
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f59e0b', marginTop: '4px' }}>
                      {totalActiveOffers} Active
                    </div>
                  </div>
                </div>

                {/* User Data Table Panel */}
                <div className="glass-panel" style={{ padding: '20px', borderRadius: '16px' }}>
                  <div className="table-container desktop-table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>User Account</th>
                          <th>Trading Volume</th>
                          <th>Orders Summary</th>
                          <th>P2P Offers</th>
                          <th>Support & Disputes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {usersList.map((u) => {
                          const regDate = u.created_at
                            ? new Date(u.created_at.includes('T') ? u.created_at : u.created_at.replace(' ', 'T') + 'Z').toLocaleDateString()
                            : '—';
                          
                          return (
                            <tr key={u.id} className="table-row">
                              {/* USER ACCOUNT (Avatar + Name + ID + Date) */}
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                  <div style={{
                                    width: '38px',
                                    height: '38px',
                                    borderRadius: '50%',
                                    background: 'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)',
                                    color: '#fff',
                                    fontWeight: 800,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '0.9rem',
                                    boxShadow: '0 2px 8px rgba(99, 102, 241, 0.3)',
                                    flexShrink: 0
                                  }}>
                                    {u.username ? u.username.substring(0, 2).toUpperCase() : 'U'}
                                  </div>
                                  <div>
                                    <div style={{ fontWeight: 800, color: 'var(--text-main)', fontSize: '0.95rem' }}>
                                      {u.username}
                                    </div>
                                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                                      <span style={{ fontWeight: 700, color: 'var(--secondary)' }}>#ID {u.id}</span>
                                      <span>•</span>
                                      <span>Joined {regDate}</span>
                                    </div>
                                  </div>
                                </div>
                              </td>

                              {/* TRADING VOLUME */}
                              <td>
                                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: u.total_volume > 0 ? '#10b981' : 'var(--text-muted)' }}>
                                  ${(u.total_volume || 0).toFixed(2)}
                                </div>
                              </td>

                              {/* ORDERS SUMMARY */}
                              <td>
                                <div>
                                  <span style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--text-main)' }}>
                                    {u.total_orders || 0} {u.total_orders === 1 ? 'Order' : 'Orders'}
                                  </span>
                                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                    <span style={{ color: '#10b981', fontWeight: 700 }}>{u.completed_orders || 0} Settled</span>
                                    {u.active_orders > 0 && <span style={{ color: '#f59e0b', fontWeight: 700, marginLeft: '6px' }}>• {u.active_orders} Active</span>}
                                    {u.cancelled_orders > 0 && <span style={{ color: '#ef4444', fontWeight: 700, marginLeft: '6px' }}>• {u.cancelled_orders} Cancelled</span>}
                                  </div>
                                </div>
                              </td>

                              {/* P2P OFFERS */}
                              <td>
                                <div style={{ fontSize: '0.88rem' }}>
                                  <strong style={{ color: 'var(--text-main)' }}>{u.total_offers || 0}</strong> {u.total_offers === 1 ? 'Offer' : 'Offers'}
                                  {u.active_offers > 0 && (
                                    <div style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 700, marginTop: '2px' }}>
                                      🟢 {u.active_offers} Active Live
                                    </div>
                                  )}
                                </div>
                              </td>

                              {/* SUPPORT & DISPUTES */}
                              <td>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                  {u.support_tickets > 0 ? (
                                    <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '3px 10px', borderRadius: '999px', background: 'rgba(59,130,246,0.15)', color: '#3b82f6', border: '1px solid rgba(59,130,246,0.3)' }}>
                                      🎧 {u.support_tickets} Tickets
                                    </span>
                                  ) : (
                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>0 Tickets</span>
                                  )}

                                  {u.appeals_count > 0 && (
                                    <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '3px 10px', borderRadius: '999px', background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)' }}>
                                      🚨 {u.appeals_count} Disputes
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card ListView (<768px) */}
                  <div className="mobile-card-list">
                    {usersList.map((u) => (
                      <div key={u.id} className="mobile-data-card glass-panel" style={{ padding: '16px', borderRadius: '14px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '50%',
                              background: 'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)',
                              color: '#fff',
                              fontWeight: 800,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.82rem'
                            }}>
                              {u.username ? u.username.substring(0, 2).toUpperCase() : 'U'}
                            </div>
                            <div>
                              <div style={{ fontWeight: 800, color: 'var(--text-main)' }}>{u.username}</div>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Joined {new Date(u.created_at).toLocaleDateString()}</div>
                            </div>
                          </div>
                          <span className="badge badge-pending">User #{u.id}</span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.82rem', borderTop: '1px solid var(--border-glass)', paddingTop: '10px' }}>
                          <div><span style={{ color: 'var(--text-muted)' }}>Volume: </span><strong style={{ color: '#10b981' }}>${(u.total_volume || 0).toFixed(2)}</strong></div>
                          <div><span style={{ color: 'var(--text-muted)' }}>Orders: </span><strong>{u.total_orders || 0}</strong></div>
                          <div><span style={{ color: 'var(--text-muted)' }}>Offers: </span><strong>{u.total_offers || 0}</strong></div>
                          <div><span style={{ color: 'var(--text-muted)' }}>Tickets: </span><strong>{u.support_tickets || 0}</strong></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* EXCHANGE RATE SETTINGS TAB */}
          {activeTab === 'exchange' && (
            <div>
              <h2 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '20px', color: 'var(--text-main)' }}>Exchange Rate Settings</h2>

              <div className="glass-panel" style={{ padding: '28px', maxWidth: '600px', borderColor: 'var(--border-glass)' }}>
                {rateMsg && <div style={{ color: '#10b981', marginBottom: '14px', fontSize: '0.9rem', fontWeight: 600 }}>{rateMsg}</div>}
                {rateError && <div style={{ color: '#ef4444', marginBottom: '14px', fontSize: '0.9rem', fontWeight: 600 }}>{rateError}</div>}

                <form onSubmit={handleUpdateRates}>
                  <div className="form-group">
                    <label className="form-label">System Buy Rate ($)</label>
                    <input
                      type="number"
                      step="any"
                      className="form-input"
                      value={buyRate}
                      onChange={(e) => setBuyRate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: '24px' }}>
                    <label className="form-label">System Sell Rate ($)</label>
                    <input
                      type="number"
                      step="any"
                      className="form-input"
                      value={sellRate}
                      onChange={(e) => setSellRate(e.target.value)}
                      required
                    />
                  </div>

                  <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', borderRadius: '10px' }}>
                    <Save size={18} /> Update System Rates
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* HOME BANNERS & FEATURE CARDS MANAGER TAB */}
          {activeTab === 'banners' && (
            <div className="animate-fade-in">
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '24px',
                flexWrap: 'wrap',
                gap: '16px'
              }}>
                <div>
                  <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
                    <Sliders size={26} color="#6366f1" /> Home Banners & Feature Cards
                  </h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px', margin: 0 }}>
                    Drag and drop cards to reorder their slide position on the user Home page carousel in real-time
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                  <button onClick={handleOpenCreateBanner} className="btn btn-primary" style={{ borderRadius: '999px', padding: '8px 20px' }}>
                    <Plus size={16} /> Add New Banner Slide
                  </button>
                </div>
              </div>

              {adminBanners.length === 0 ? (
                <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <Sliders size={44} color="var(--primary)" style={{ marginBottom: '12px' }} />
                  <h3>No Home Banners Found</h3>
                  <p style={{ fontSize: '0.9rem', marginTop: '4px' }}>Click "Add New Banner Slide" above to create your first home screen slide.</p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
                  {adminBanners.map((b, idx) => {
                    const getIconComp = (name) => {
                      switch (name) {
                        case 'ArrowLeftRight': return ArrowLeftRight;
                        case 'ShieldCheck': return ShieldCheck;
                        case 'Zap': return Zap;
                        case 'TrendingUp': return TrendingUp;
                        case 'Sparkles': return Sparkles;
                        case 'Headphones': return Headphones;
                        case 'Flame': return Flame;
                        case 'Rocket': return Rocket;
                        case 'Megaphone': return Megaphone;
                        case 'Users': default: return Users;
                      }
                    };
                    const IconComp = getIconComp(b.icon_name);
                    const isDragging = draggedBannerIdx === idx;
                    const isDragOver = dragOverBannerIdx === idx;

                    return (
                      <div 
                        key={b.id} 
                        draggable={true}
                        onDragStart={(e) => handleBannerDragStart(e, idx)}
                        onDragOver={(e) => handleBannerDragOver(e, idx)}
                        onDrop={(e) => handleBannerDrop(e, idx)}
                        className="glass-panel" 
                        style={{
                          padding: '22px',
                          borderRadius: '16px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          border: isDragOver
                            ? '2px solid #6366f1'
                            : b.is_active ? '1px solid var(--border-glass)' : '1px dashed #ef4444',
                          opacity: isDragging ? 0.4 : (b.is_active ? 1 : 0.7),
                          transform: isDragOver ? 'scale(1.02)' : 'none',
                          transition: 'transform 0.2s ease, border-color 0.2s ease, opacity 0.2s ease',
                          cursor: 'grab'
                        }}
                        title="Drag and drop to reorder position"
                      >
                        <div>
                          {/* Banner Header & Badges */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }} title="Drag handle">
                              <GripVertical size={18} color="var(--text-muted)" style={{ cursor: 'grab' }} />
                            </div>

                            <span 
                              onClick={(e) => { e.stopPropagation(); handleToggleBannerStatus(b); }}
                              className={`badge ${b.is_active ? 'badge-settled' : 'badge-cancelled'}`} 
                              style={{ fontSize: '0.72rem', padding: '3px 10px', cursor: 'pointer' }}
                              title="Click to toggle Active/Hidden status"
                            >
                              {b.is_active ? '🟢 ACTIVE' : '⚪ HIDDEN'}
                            </span>
                          </div>

                          {/* Live Banner Preview Box */}
                          <div style={{
                            padding: '18px 20px',
                            borderRadius: '14px',
                            background: 'var(--bg-glass)',
                            border: '1px solid var(--border-glass)',
                            marginBottom: '16px'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
                              <div style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '10px',
                                background: b.gradient || 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                boxShadow: b.shadow || '0 4px 12px rgba(99, 102, 241, 0.3)'
                              }}>
                                <IconComp size={19} color="#fff" />
                              </div>
                              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0, lineHeight: 1.2 }}>
                                {b.title}
                              </h3>
                            </div>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: 1.5, margin: 0 }}>
                              {b.desc}
                            </p>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div style={{ display: 'flex', gap: '8px', paddingTop: '10px', borderTop: '1px solid var(--border-glass)' }}>
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleOpenEditBanner(b); }} 
                            className="btn btn-secondary btn-sm" 
                            style={{ flex: 1, borderRadius: '8px', justifyContent: 'center' }}
                          >
                            <Edit3 size={14} /> Edit Slide
                          </button>

                          <button 
                            onClick={(e) => { e.stopPropagation(); handleDeleteBannerSlide(b.id); }} 
                            className="btn btn-sm" 
                            style={{ background: 'rgba(239, 68, 68, 0.12)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '8px', padding: '0 12px' }}
                            title="Delete Slide"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* CANCEL REQUESTS TAB */}
          {activeTab === 'cancel_requests' && (
            <div className="animate-fade-in">
              <div style={{ marginBottom: '24px' }}>
                <h2 style={{ fontWeight: 800, fontSize: '1.4rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <X size={22} style={{ color: '#f59e0b' }} /> Cancellation Requests
                </h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                  Users who have requested to cancel their Direct Exchange orders. Accept or Reject with optional feedback.
                </p>
              </div>

              {cancelRequests.length === 0 ? (
                <div className="glass-panel" style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
                  <CheckCircle2 size={40} style={{ opacity: 0.4, marginBottom: '12px' }} />
                  <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>No Pending Cancel Requests</div>
                  <div style={{ fontSize: '0.85rem', marginTop: '6px' }}>All clear — no users are requesting cancellations right now.</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {cancelRequests.map((req) => {
                    const userName = req.buyer_username || req.seller_username || 'Unknown User';
                    const isLoading = cancelActionLoading === req.id;
                    const reqAt = req.cancel_requested_at
                      ? new Date(req.cancel_requested_at.includes('T') ? req.cancel_requested_at : req.cancel_requested_at.replace(' ', 'T') + 'Z').toLocaleString()
                      : '—';
                    return (
                      <div key={req.id} className="glass-panel" style={{ padding: '20px 24px' }}>
                        {/* Header Row */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ fontWeight: 800, color: 'var(--secondary)', fontSize: '1rem' }}>{req.universal_id}</span>
                            <span className="badge badge-pending" style={{ fontSize: '0.72rem' }}>⚡ EXCHANGE</span>
                            <span style={{ background: 'rgba(245,158,11,0.15)', color: '#f59e0b', padding: '2px 10px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700, border: '1px solid rgba(245,158,11,0.3)' }}>
                              🕐 CANCEL REQUESTED
                            </span>
                          </div>
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Requested: {reqAt}</span>
                        </div>

                        {/* Order Details */}
                        <div style={{ display: 'flex', gap: '24px', marginBottom: '16px', flexWrap: 'wrap', fontSize: '0.9rem' }}>
                          <div><span style={{ color: 'var(--text-muted)' }}>User: </span><strong style={{ color: 'var(--text-main)' }}>{userName}</strong></div>
                          <div><span style={{ color: 'var(--text-muted)' }}>Amount: </span><strong style={{ color: 'var(--text-main)' }}>{req.amount} Units</strong></div>
                          <div><span style={{ color: 'var(--text-muted)' }}>Rate: </span><strong style={{ color: '#10b981' }}>${req.price?.toFixed(2)}</strong></div>
                          <div><span style={{ color: 'var(--text-muted)' }}>Total: </span><strong style={{ color: '#10b981' }}>${(req.amount * req.price).toFixed(2)}</strong></div>
                        </div>

                        {/* Feedback Input */}
                        <div style={{ marginBottom: '14px' }}>
                          <label style={{ color: 'var(--text-muted)', fontSize: '0.82rem', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                            Feedback message for rejection (optional)
                          </label>
                          <input
                            type="text"
                            className="form-control"
                            placeholder="Enter reason for rejection..."
                            value={cancelFeedbacks[req.id] || ''}
                            onChange={(e) => setCancelFeedbacks(prev => ({ ...prev, [req.id]: e.target.value }))}
                            style={{ width: '100%', borderRadius: '10px', fontSize: '0.88rem', padding: '10px 14px' }}
                            disabled={isLoading}
                          />
                        </div>

                        {/* Action Buttons */}
                        <div style={{ display: 'flex', gap: '10px' }}>
                          <button
                            className="btn btn-success"
                            style={{ borderRadius: '10px', fontWeight: 700, flex: 1, padding: '10px 16px', justifyContent: 'center' }}
                            onClick={() => handleCancelResponse(req.id, 'accept')}
                            disabled={isLoading}
                          >
                            <CheckCircle2 size={16} /> {isLoading ? 'Accepting...' : 'Accept Cancellation'}
                          </button>
                          <button
                            className="btn btn-danger"
                            style={{ borderRadius: '10px', fontWeight: 700, flex: 1, padding: '10px 16px', justifyContent: 'center' }}
                            onClick={() => handleCancelResponse(req.id, 'reject')}
                            disabled={isLoading}
                          >
                            <X size={16} /> {isLoading ? 'Rejecting...' : 'Reject Cancellation'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </main>

        {/* Single Offer Inspector Modal */}
        {selectedOfferId && (
          <SingleOfferModal
            offerId={selectedOfferId}
            onClose={() => setSelectedOfferId(null)}
            onRefresh={fetchDashboard}
          />
        )}

        {/* Create / Edit Home Banner Modal */}
        {showBannerModal && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(8px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}>
            <div className="glass-panel animate-fade-in" style={{ width: '100%', maxWidth: '540px', padding: '28px', borderRadius: '20px', boxShadow: '0 20px 50px rgba(0,0,0,0.5)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-main)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sliders size={20} color="#6366f1" />
                  {editingBanner ? 'Edit Home Banner Slide' : 'Create New Home Banner Slide'}
                </h3>
                <button onClick={() => setShowBannerModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSaveBanner}>
                <div className="form-group">
                  <label className="form-label">Banner Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., Direct Peer-to-Peer"
                    value={bannerForm.title}
                    onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-input"
                    rows="3"
                    placeholder="e.g., Create custom buy or sell offers with your own rates..."
                    value={bannerForm.desc}
                    onChange={(e) => setBannerForm({ ...bannerForm, desc: e.target.value })}
                    required
                    style={{ resize: 'vertical' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                  <div>
                    <label className="form-label">Icon Name</label>
                    <select
                      className="form-select"
                      value={bannerForm.icon_name}
                      onChange={(e) => setBannerForm({ ...bannerForm, icon_name: e.target.value })}
                    >
                      <option value="Users">👥 Users (P2P)</option>
                      <option value="ArrowLeftRight">⚡ ArrowLeftRight (Exchange)</option>
                      <option value="ShieldCheck">🛡️ ShieldCheck (Escrow)</option>
                      <option value="Megaphone">📢 Megaphone (Announcement)</option>
                      <option value="Zap">⚡ Zap (Lightning)</option>
                      <option value="TrendingUp">📈 TrendingUp (Market)</option>
                      <option value="Sparkles">✨ Sparkles (Feature)</option>
                      <option value="Headphones">🎧 Headphones (Support)</option>
                      <option value="Flame">🔥 Flame (Hot)</option>
                      <option value="Rocket">🚀 Rocket (Growth)</option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label">Color Theme / Gradient</label>
                    <select
                      className="form-select"
                      value={bannerForm.gradient}
                      onChange={(e) => {
                        const val = e.target.value;
                        let sh = '0 4px 12px rgba(99, 102, 241, 0.3)';
                        if (val.includes('#06b6d4')) sh = '0 4px 12px rgba(6, 182, 212, 0.3)';
                        if (val.includes('#10b981')) sh = '0 4px 12px rgba(16, 185, 129, 0.3)';
                        if (val.includes('#f59e0b')) sh = '0 4px 12px rgba(245, 158, 11, 0.3)';
                        if (val.includes('#ef4444')) sh = '0 4px 12px rgba(239, 68, 68, 0.3)';
                        if (val.includes('#8b5cf6')) sh = '0 4px 12px rgba(139, 92, 246, 0.3)';
                        setBannerForm({ ...bannerForm, gradient: val, shadow: sh });
                      }}
                    >
                      <option value="linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)">🟣 Indigo / Purple</option>
                      <option value="linear-gradient(135deg, #06b6d4 0%, #0284c7 100%)">🔵 Cyan / Sky Blue</option>
                      <option value="linear-gradient(135deg, #10b981 0%, #059669 100%)">🟢 Emerald / Green</option>
                      <option value="linear-gradient(135deg, #f59e0b 0%, #d97706 100%)">🟠 Amber / Gold</option>
                      <option value="linear-gradient(135deg, #ef4444 0%, #dc2626 100%)">🔴 Rose / Red</option>
                      <option value="linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)">💜 Light Violet</option>
                    </select>
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '24px' }}>
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={bannerForm.is_active}
                    onChange={(e) => setBannerForm({ ...bannerForm, is_active: parseInt(e.target.value, 10) })}
                  >
                    <option value={1}>🟢 ACTIVE (Visible on Home)</option>
                    <option value={0}>⚪ HIDDEN (Draft)</option>
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setShowBannerModal(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    <Save size={16} /> Save Banner Slide
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

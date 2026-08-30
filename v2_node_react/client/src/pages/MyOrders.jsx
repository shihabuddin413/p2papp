import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import OrderBadge from '../components/OrderBadge';
import { ShoppingBag, ArrowRight, RefreshCw, Users, ArrowLeftRight, XCircle, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ordersSubTab, setOrdersSubTab] = useState('p2p'); // 'p2p', 'exchange'
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  const { user, authFetch } = useAuth();

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getCancelWaitSec = (createdAt) => {
    if (!createdAt) return 0;
    const elapsed = Math.floor((now - new Date(createdAt).getTime()) / 1000);
    return Math.max(0, 30 - elapsed);
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/p2p/my-orders');
      const data = await res.json();
      console.log('[MyOrders] API response:', res.status, data);
      if (data.success) {
        setOrders(data.orders);
        const hasP2p = data.orders.some(o => o.order_type === 'P2P');
        const hasExchange = data.orders.some(o => o.order_type === 'EXCHANGE');
        if (!hasP2p && hasExchange) {
          setOrdersSubTab('exchange');
        }
      } else {
        setError(data.message || 'Failed to load orders');
        console.error('[MyOrders] API error:', data);
      }
    } catch (err) {
      setError('Could not connect to server. Please refresh.');
      console.error('[MyOrders] fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const [cancelFeedbackMsg, setCancelFeedbackMsg] = useState(null); // { action, feedback, universalId }

  // Socket.IO: listen for admin's cancel response in real-time
  useEffect(() => {
    if (!user) return;
    const socket = io('http://localhost:5000', { transports: ['websocket', 'polling'] });
    socket.on('connect', () => {
      socket.emit('join_user_room', user.id);
    });
    socket.on('exchange_cancel_response', (data) => {
      setCancelFeedbackMsg(data);
      fetchOrders();
    });
    return () => socket.disconnect();
  }, [user]);

  const handleCancelExchange = async (orderId) => {
    setActionLoadingId(orderId);
    setMsg('');
    setError('');
    try {
      const res = await authFetch(`/api/exchange/${orderId}/cancel`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setMsg('Cancellation request submitted. Awaiting admin approval...');
        fetchOrders();
      } else {
        setError(data.message || 'Failed to submit cancellation request');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoadingId(null);
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'PENDING': return 'Pending Payment';
      case 'PAYMENT_SENT': return 'Payment Sent';
      case 'PAYMENT_CONFIRMED': return 'Payment Confirmed';
      case 'SETTLED': return 'Settled by Admin';
      case 'EXECUTED': return 'Executed';
      case 'IN_APPEAL': return 'In Appeal';
      case 'CANCELLED': return 'Cancelled';
      case 'CANCEL_REQUESTED': return 'Canceling...';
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
      case 'CANCEL_REQUESTED': return '#9ca3af';
      default: return '#d97706';
    }
  };

  const p2pCount = orders.filter(o => o.order_type === 'P2P').length;
  const exchangeCount = orders.filter(o => o.order_type === 'EXCHANGE').length;

  const filteredOrders = orders.filter(o => {
    if (ordersSubTab === 'p2p') return o.order_type === 'P2P';
    if (ordersSubTab === 'exchange') return o.order_type === 'EXCHANGE';
    return true;
  });

  return (
    <div className="container animate-fade-in" style={{ padding: '24px 16px' }}>
      
      {/* Header - Single Row Inline Icon & Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #06b6d4 0%, #6366f1 100%)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: '0 4px 14px rgba(6, 182, 212, 0.3)'
          }}>
            <ShoppingBag size={22} color="#fff" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.45rem', fontWeight: 800, margin: 0, lineHeight: 1.2, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span>My Orders</span>
              <span style={{
                minWidth: '26px',
                height: '26px',
                padding: '0 8px',
                borderRadius: '999px',
                background: 'linear-gradient(135deg, #06b6d4 0%, #6366f1 100%)',
                color: '#fff',
                fontSize: '0.85rem',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(6, 182, 212, 0.3)'
              }}>
                {orders.length}
              </span>
              <button 
                onClick={fetchOrders} 
                title="Refresh Orders"
                style={{ 
                  width: '32px', 
                  height: '32px', 
                  minHeight: '32px',
                  maxHeight: '32px',
                  padding: 0, 
                  borderRadius: '50%', 
                  background: 'rgba(255, 255, 255, 0.06)',
                  border: '1px solid var(--border-glass)',
                  color: 'var(--text-muted)',
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                  transition: 'all 0.2s ease',
                  outline: 'none',
                  marginLeft: '2px'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--secondary)';
                  e.currentTarget.style.borderColor = 'var(--secondary)';
                  e.currentTarget.style.background = 'rgba(6, 182, 212, 0.12)';
                  e.currentTarget.style.transform = 'rotate(60deg)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--text-muted)';
                  e.currentTarget.style.borderColor = 'var(--border-glass)';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                  e.currentTarget.style.transform = 'rotate(0deg)';
                }}
              >
                <RefreshCw size={15} />
              </button>
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: '2px', lineHeight: 1.3 }}>
              History and live status of your trading activities
            </p>
          </div>
        </div>
      </div>

      {/* Simple One Line Tabs: P2P | Exchange */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px' }}>
        <button 
          onClick={() => setOrdersSubTab('p2p')}
          className={`btn btn-sm ${ordersSubTab === 'p2p' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ borderRadius: '999px', padding: '6px 20px', fontWeight: 700 }}
        >
          P2P ({p2pCount})
        </button>

        <button 
          onClick={() => setOrdersSubTab('exchange')}
          className={`btn btn-sm ${ordersSubTab === 'exchange' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ borderRadius: '999px', padding: '6px 20px', fontWeight: 700 }}
        >
          Exchange ({exchangeCount})
        </button>
      </div>

      {msg && (
        <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '12px 16px', borderRadius: '10px', color: '#10b981', marginBottom: '16px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
          <CheckCircle2 size={16} /> {msg}
        </div>
      )}

      {error && (
        <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '12px 16px', borderRadius: '10px', color: '#ef4444', marginBottom: '16px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* Admin Cancellation Response Notification */}
      {cancelFeedbackMsg && (
        <div style={{
          background: cancelFeedbackMsg.action === 'accept' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
          border: `1px solid ${cancelFeedbackMsg.action === 'accept' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
          padding: '14px 16px', borderRadius: '12px', marginBottom: '16px', fontSize: '0.88rem',
          display: 'flex', alignItems: 'flex-start', gap: '10px'
        }}>
          {cancelFeedbackMsg.action === 'accept'
            ? <CheckCircle2 size={18} color="#10b981" style={{ flexShrink: 0, marginTop: '1px' }} />
            : <AlertCircle size={18} color="#ef4444" style={{ flexShrink: 0, marginTop: '1px' }} />}
          <div>
            <div style={{ fontWeight: 700, color: cancelFeedbackMsg.action === 'accept' ? '#10b981' : '#ef4444', marginBottom: '4px' }}>
              {cancelFeedbackMsg.action === 'accept' ? '✅ Cancellation Approved' : '❌ Cancellation Rejected'} — {cancelFeedbackMsg.universalId}
            </div>
            <div style={{ color: 'var(--text-main)', fontSize: '0.85rem' }}>{cancelFeedbackMsg.feedback}</div>
            <button onClick={() => setCancelFeedbackMsg(null)} style={{ marginTop: '8px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.78rem', padding: 0 }}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>Loading orders...</div>
      ) : filteredOrders.length === 0 ? (
        <div className="glass-panel" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <ShoppingBag size={48} color="var(--border-glass)" style={{ marginBottom: '16px' }} />
          <h3 style={{ color: 'var(--text-main)' }}>No trades found</h3>
          <p style={{ marginTop: '8px' }}>Explore active offers on the P2P marketplace or perform a direct exchange!</p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '24px' }}>
            <Link to="/p2p" className="btn btn-primary" style={{ borderRadius: '999px' }}>P2P Market</Link>
            <Link to="/exchange" className="btn btn-secondary" style={{ borderRadius: '999px' }}>Direct Exchange</Link>
          </div>
        </div>
      ) : (
        <div>
          {/* Desktop Table View (hidden on mobile) */}
          <div className="glass-panel desktop-table-container" style={{ padding: '8px' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order Reference ID</th>
                  <th>Type</th>
                  <th>Buyer</th>
                  <th>Seller</th>
                  <th>Amount</th>
                  <th>Unit Price</th>
                  <th>Total ($)</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => {
                  const total = order.amount * order.price;
                  const isBuyer = user && order.buyer_id === user.id;
                  const isP2P = order.order_type === 'P2P';
                  const displayUid = order.universal_id || `#${order.id}`;
                  const isCancelRequested = !isP2P && order.status === 'CANCEL_REQUESTED';
                  const canUserCancelExchange = !isP2P && order.status === 'PENDING' && !order.cancel_rejected && !order.cancel_feedback;
                  const isCancelled = order.status === 'CANCELLED';

                  return (
                    <tr 
                      key={order.id} 
                      className="table-row" 
                      style={isCancelled ? { background: 'rgba(239, 68, 68, 0.08)' } : {}}
                    >
                      <td style={{ fontWeight: 800, color: 'var(--secondary)' }}>{displayUid}</td>
                      <td>
                        <span className={`badge ${isP2P ? 'badge-sent' : 'badge-pending'}`}>
                          {isP2P ? '👥 P2P' : '⚡ EXCHANGE'}
                        </span>
                      </td>
                      <td>{order.buyer_username || (isBuyer ? user?.username : 'System')}</td>
                      <td>{order.seller_username || (!isBuyer ? user?.username : 'System')}</td>
                      <td style={{ fontWeight: 600 }}>{order.amount}</td>
                      <td>${order.price.toFixed(2)}</td>
                      <td style={{ fontWeight: 700, color: '#10b981' }}>${total.toFixed(2)}</td>
                      <td><OrderBadge status={order.status} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                          <Link to={`/order/${order.universal_id || order.id}`} className="btn btn-sm btn-secondary" style={{ borderRadius: '8px' }}>
                            {isP2P ? 'View Room' : 'View Details'} <ArrowRight size={14} />
                          </Link>
                          {isCancelRequested && (
                            <button
                              className="btn btn-sm"
                              style={{ borderRadius: '8px', padding: '4px 10px', fontSize: '0.78rem', background: '#374151', color: '#9ca3af', border: '1px solid #4b5563', cursor: 'not-allowed', opacity: 0.85 }}
                              disabled
                              title="Awaiting admin approval"
                            >
                              <span style={{ display: 'inline-block', animation: 'pulse 1.5s ease-in-out infinite' }}>⏳</span> Canceling...
                            </button>
                          )}
                          {canUserCancelExchange && (
                            <button
                              onClick={() => handleCancelExchange(order.id)}
                              className="btn btn-sm btn-danger"
                              style={{ borderRadius: '8px', padding: '4px 10px', fontSize: '0.78rem' }}
                              disabled={actionLoadingId === order.id}
                              title="Request Cancellation"
                            >
                              <XCircle size={14} /> {actionLoadingId === order.id ? 'Requesting...' : 'Cancel'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card ListView (shown only on mobile <768px) */}
          <div className="mobile-card-list">
            {filteredOrders.map((order) => {
              const total = order.amount * order.price;
              const isBuyer = user && order.buyer_id === user.id;
              const isP2P = order.order_type === 'P2P';
              const displayUid = order.universal_id || `#${order.id}`;
              const isCancelRequestedCard = !isP2P && order.status === 'CANCEL_REQUESTED';
              const canUserCancelExchange = !isP2P && order.status === 'PENDING' && !order.cancel_rejected && !order.cancel_feedback;
              const isCancelledCard = order.status === 'CANCELLED';

              return (
                <div 
                  key={order.id} 
                  className="mobile-data-card glass-panel"
                  style={isCancelledCard ? { background: 'rgba(239, 68, 68, 0.08)' } : {}}
                >
                  {/* Top Bar: Order ID badge on top left | Type • Status on top right */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="badge badge-sent" style={{ fontSize: '0.78rem', padding: '4px 10px', letterSpacing: '0.02em' }}>
                      {displayUid}
                    </span>

                    <div style={{ fontSize: '0.78rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ color: 'var(--text-main)', fontWeight: 700 }}>{isP2P ? '👥 P2P' : '⚡ EXCHANGE'}</span>
                      <span style={{ color: 'var(--text-dim)' }}>•</span>
                      <span style={{ color: getStatusColor(order.status), fontWeight: 700 }}>
                        {getStatusText(order.status)}
                      </span>
                    </div>
                  </div>

                  {/* Summary Info Description */}
                  <div style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-glass)', padding: '12px', borderRadius: '10px', fontSize: '0.85rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{isP2P ? (isBuyer ? 'Buying' : 'Selling') : 'Exchanging'}:</span>
                      <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{order.amount} Units @ ${order.price.toFixed(2)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Total Value:</span>
                      <span style={{ fontWeight: 800, color: '#10b981' }}>${total.toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <Link to={`/order/${order.universal_id || order.id}`} className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center', borderRadius: '10px' }}>
                      {isP2P ? 'View Room' : 'View Details'} <ArrowRight size={16} />
                    </Link>
                    {isCancelRequestedCard && (
                      <button
                        className="btn"
                        style={{ borderRadius: '10px', padding: '0 14px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px', background: '#374151', color: '#9ca3af', border: '1px solid #4b5563', cursor: 'not-allowed', opacity: 0.85 }}
                        disabled
                        title="Awaiting admin approval"
                      >
                        ⏳ Canceling...
                      </button>
                    )}
                    {canUserCancelExchange && (
                      <button
                        onClick={() => handleCancelExchange(order.id)}
                        className="btn btn-danger"
                        style={{ borderRadius: '10px', padding: '0 14px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                        disabled={actionLoadingId === order.id}
                      >
                        <XCircle size={16} /> {actionLoadingId === order.id ? '...' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}

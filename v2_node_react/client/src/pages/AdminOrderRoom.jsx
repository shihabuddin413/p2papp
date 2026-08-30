import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import OrderBadge from '../components/OrderBadge';
import ChatBox from '../components/ChatBox';
import ProofUploader from '../components/ProofUploader';
import AdminBannerNotification from '../components/AdminBannerNotification';
import { ArrowLeft, Shield, CheckCircle2, AlertCircle, RefreshCw, Save, ArrowLeftRight, Clock, XCircle } from 'lucide-react';

export default function AdminOrderRoom() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusInput, setStatusInput] = useState('');
  const [updateMsg, setUpdateMsg] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [cancelFeedbackInput, setCancelFeedbackInput] = useState('');
  const { authFetch } = useAuth();

  const handleCancelResponse = async (action) => {
    if (!order) return;
    setActionLoading(true);
    setUpdateMsg('');
    setError('');
    try {
      const res = await authFetch(`/api/admin/exchange/${order.id}/cancel-response`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, feedback: cancelFeedbackInput })
      }, true);
      
      const text = await res.text();
      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch (e) {
        throw new Error(`Server returned invalid response: ${text.slice(0, 100)}`);
      }

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Action failed');
      }

      setUpdateMsg(data.message || 'Response recorded successfully');
      fetchOrder();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const fetchOrder = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch(`/api/p2p/order/${id}`, {}, true);
      const text = await res.text();
      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch (e) {
        throw new Error(`Server returned invalid response: ${text.slice(0, 100)}`);
      }

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Order room not found');
      }
      setOrder(data.order);
      setStatusInput(data.order.status);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setUpdateMsg('');

    try {
      const res = await authFetch(`/api/admin/orders/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: statusInput })
      }, true);

      const text = await res.text();
      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch (e) {
        throw new Error(`Server returned invalid response: ${text.slice(0, 100)}`);
      }

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to update order status');
      }

      setUpdateMsg(`Order status updated to ${statusInput}`);
      fetchOrder();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <div className="container" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading Admin Order Inspector...</div>;
  }

  if (error || !order) {
    return (
      <div className="container" style={{ padding: '60px 16px', display: 'flex', justifyContent: 'center' }}>
        <div className="glass-panel" style={{ padding: '36px', textAlign: 'center', maxWidth: '440px' }}>
          <AlertCircle size={40} color="#ef4444" style={{ marginBottom: '12px' }} />
          <h3>Admin Room Error</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '8px' }}>{error || 'Unable to access order room'}</p>
          <Link to="/admin/dashboard" className="btn btn-secondary" style={{ marginTop: '20px' }}>
            <ArrowLeft size={16} /> Return to Admin Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const totalValue = order.amount * order.price;
  const isExchangeOrder = order.order_type === 'EXCHANGE';
  const displayUid = order.universal_id || `#${order.id}`;

  // ==================================================
  // RENDER CLEAN MINIMAL ADMIN EXCHANGE INSPECTION VIEW (No Chat)
  // ==================================================
  if (isExchangeOrder) {
    return (
      <div>
        <AdminBannerNotification />

        <div className="container animate-fade-in" style={{ padding: '24px 16px 90px 16px', maxWidth: '720px' }}>
          
          <Link to="/admin/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#d97706', textDecoration: 'none', marginBottom: '16px', fontWeight: 600, fontSize: '0.9rem' }}>
            <ArrowLeft size={16} /> Back to Admin Dashboard
          </Link>

          {/* Admin Minimal Header */}
          <div style={{
            background: 'rgba(245, 158, 11, 0.15)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            borderRadius: '12px',
            padding: '12px 18px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            color: '#d97706',
            fontSize: '0.88rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ArrowLeftRight size={18} />
              <span><strong>ADMIN INSPECTOR</strong> — Direct Exchange Order {displayUid}</span>
            </div>
            <button onClick={fetchOrder} className="btn btn-sm btn-secondary" style={{ borderColor: 'rgba(245, 158, 11, 0.4)' }}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px', borderColor: 'var(--border-glass)' }}>
            
            {/* Order Info */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)' }}>Exchange {displayUid}</h2>
                  <OrderBadge status={order.status} />
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '4px' }}>
                  System Exchange Order | Executed: {new Date(order.created_at).toLocaleString()}
                </p>
              </div>
            </div>

            {/* Details Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '24px' }}>
              <div style={{ background: 'var(--bg-glass)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-glass)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600 }}>Trader Username</span>
                <div style={{ fontWeight: 700, marginTop: '2px', color: 'var(--secondary)' }}>
                  {order.buyer_username || order.seller_username || 'User'}
                </div>
              </div>

              <div style={{ background: 'var(--bg-glass)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-glass)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600 }}>Units Transacted</span>
                <div style={{ fontWeight: 700, marginTop: '2px', color: 'var(--text-main)' }}>{order.amount} Units</div>
              </div>

              <div style={{ background: 'var(--bg-glass)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-glass)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600 }}>Conversion Rate</span>
                <div style={{ fontWeight: 700, marginTop: '2px', color: 'var(--secondary)' }}>${order.price.toFixed(2)} / unit</div>
              </div>

              <div style={{ background: 'var(--bg-glass)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-glass)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600 }}>Total Value</span>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: '2px', color: '#10b981' }}>${totalValue.toFixed(2)}</div>
              </div>
            </div>

            {/* Status Controller & Cancellation Request Action Box */}
            <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '20px' }}>
              {order.status === 'CANCEL_REQUESTED' && (
                <div style={{
                  background: 'var(--bg-glass)',
                  border: '1px solid var(--border-glass)',
                  borderRadius: '16px',
                  padding: '20px',
                  marginBottom: '24px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '0.95rem', color: '#f59e0b' }}>
                      <Clock size={18} /> Cancellation Requested by User
                    </div>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Action Required</span>
                  </div>

                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '16px', lineHeight: 1.4 }}>
                    User has requested to cancel this Direct Exchange order. Choose to Accept or Reject with optional feedback message.
                  </p>

                  <div style={{ marginBottom: '16px' }}>
                    <label style={{ color: 'var(--text-muted)', fontSize: '0.8rem', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                      Feedback message for rejection (optional)
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Enter reason for rejection..."
                      value={cancelFeedbackInput}
                      onChange={(e) => setCancelFeedbackInput(e.target.value)}
                      style={{ width: '100%', borderRadius: '10px', fontSize: '0.88rem', padding: '10px 14px' }}
                      disabled={actionLoading}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      className="btn btn-success"
                      style={{ borderRadius: '10px', fontWeight: 700, flex: 1, padding: '10px 16px', justifyContent: 'center' }}
                      onClick={() => handleCancelResponse('accept')}
                      disabled={actionLoading}
                    >
                      <CheckCircle2 size={16} /> {actionLoading ? 'Accepting...' : 'Accept Cancellation'}
                    </button>

                    <button
                      type="button"
                      className="btn btn-danger"
                      style={{ borderRadius: '10px', fontWeight: 700, flex: 1, padding: '10px 16px', justifyContent: 'center' }}
                      onClick={() => handleCancelResponse('reject')}
                      disabled={actionLoading}
                    >
                      <XCircle size={16} /> {actionLoading ? 'Rejecting...' : 'Reject Cancellation'}
                    </button>
                  </div>
                </div>
              )}

              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '12px', color: '#d97706' }}>
                Admin Order Status Controller
              </h4>

              {updateMsg && <div style={{ color: '#10b981', fontSize: '0.85rem', marginBottom: '10px', fontWeight: 600 }}>{updateMsg}</div>}

              <form onSubmit={handleUpdateStatus} style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <select
                  className="form-select"
                  value={statusInput}
                  onChange={(e) => setStatusInput(e.target.value)}
                  style={{ maxWidth: '240px' }}
                >
                  <option value="PENDING">PENDING (Pending Payment)</option>
                  <option value="PAYMENT_CONFIRMED">🟢 PAYMENT_CONFIRMED (Payment Confirmed)</option>
                  <option value="EXECUTED">⚡ EXECUTED (Exchange Completed)</option>
                  <option value="CANCELLED">🔴 CANCELLED</option>
                </select>

                <button type="submit" className="btn btn-amber" disabled={actionLoading}>
                  <Save size={16} /> {actionLoading ? 'Updating...' : 'Update Status'}
                </button>
              </form>
            </div>

          </div>

          {/* User Submitted Payment Proofs Gallery (No Live Chat) */}
          <ProofUploader orderId={order.id} isBuyer={false} isSeller={false} />

        </div>
      </div>
    );
  }

  // ==================================================
  // RENDER P2P ADMIN MEDIATION ROOM (With Live Chat)
  // ==================================================
  return (
    <div>
      {/* Top Urgent Appeal Banner Notification */}
      <AdminBannerNotification />

      <div className="container animate-fade-in" style={{ padding: '24px 16px 90px 16px', maxWidth: '980px' }}>
        
        {/* Admin Back Link */}
        <Link to="/admin/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#d97706', textDecoration: 'none', marginBottom: '16px', fontWeight: 600, fontSize: '0.9rem' }}>
          <ArrowLeft size={16} /> Back to Admin Dashboard
        </Link>

        {/* Admin Header Banner */}
        <div style={{
          background: 'rgba(245, 158, 11, 0.15)',
          border: '1px solid rgba(245, 158, 11, 0.35)',
          borderRadius: '12px',
          padding: '12px 18px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: '#d97706',
          fontSize: '0.88rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Shield size={18} />
            <span><strong>SUPER ADMIN MEDIATION ROOM</strong> — Inspecting P2P Order {displayUid}</span>
          </div>
          <button onClick={fetchOrder} className="btn btn-sm btn-secondary" style={{ borderColor: 'rgba(245, 158, 11, 0.4)' }}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px', borderColor: 'var(--border-glass)' }}>
          
          {/* Order Info Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)' }}>Order {displayUid} Details</h2>
                <OrderBadge status={order.status} />
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '4px' }}>
                Order Type: <strong>{order.order_type}</strong> | Created: {new Date(order.created_at).toLocaleString()}
              </p>
            </div>
          </div>

          {/* Trade Details Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '24px' }}>
            <div style={{ background: 'var(--bg-glass)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-glass)' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600 }}>Buyer Account</span>
              <div style={{ fontWeight: 700, marginTop: '2px', color: 'var(--secondary)' }}>
                {order.buyer_username || 'System Direct Exchange'} (ID #{order.buyer_id || 'N/A'})
              </div>
            </div>

            <div style={{ background: 'var(--bg-glass)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-glass)' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600 }}>Seller Account</span>
              <div style={{ fontWeight: 700, marginTop: '2px', color: '#10b981' }}>
                {order.seller_username || 'System Direct Exchange'} (ID #{order.seller_id || 'N/A'})
              </div>
            </div>

            <div style={{ background: 'var(--bg-glass)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-glass)' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600 }}>Payment Method</span>
              <div style={{ fontWeight: 700, marginTop: '2px', color: 'var(--text-main)' }}>{order.payment_method}</div>
            </div>

            <div style={{ background: 'var(--bg-glass)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-glass)' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600 }}>Total Fiat Value</span>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: '2px', color: '#10b981' }}>${totalValue.toFixed(2)}</div>
            </div>
          </div>

          {/* Super Admin Status Control Box */}
          <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '20px' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '12px', color: '#d97706' }}>
              Admin Order Status Controller
            </h4>

            {updateMsg && <div style={{ color: '#10b981', fontSize: '0.85rem', marginBottom: '10px', fontWeight: 600 }}>{updateMsg}</div>}

            <form onSubmit={handleUpdateStatus} style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                className="form-select"
                value={statusInput}
                onChange={(e) => setStatusInput(e.target.value)}
                style={{ maxWidth: '240px' }}
              >
                <option value="PENDING">PENDING</option>
                <option value="PAYMENT_SENT">PAYMENT_SENT</option>
                <option value="PAYMENT_CONFIRMED">🟢 PAYMENT_CONFIRMED (Payment Confirmed)</option>
                <option value="SETTLED">⚖️ SETTLED (Admin Intervention)</option>
                <option value="IN_APPEAL">🚨 IN_APPEAL</option>
                <option value="CANCELLED">🔴 CANCELLED</option>
              </select>

              <button type="submit" className="btn btn-amber" disabled={actionLoading}>
                <Save size={16} /> {actionLoading ? 'Updating...' : 'Force Status Update'}
              </button>
            </form>
          </div>

        </div>

        {/* Grid: Payment Proof Gallery + Live Chat */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
          <ProofUploader orderId={order.id} isBuyer={false} isSeller={false} />
          <ChatBox orderId={order.id} />
        </div>

      </div>
    </div>
  );
}

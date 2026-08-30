import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import OrderBadge from '../components/OrderBadge';
import ChatBox from '../components/ChatBox';
import ProofUploader from '../components/ProofUploader';
import { 
  CheckCircle2, AlertCircle, ArrowLeft, RefreshCw, AlertTriangle, 
  PhoneCall, ArrowLeftRight, ShieldCheck, Send, Copy, Check, XCircle
} from 'lucide-react';

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const { user, admin, authFetch } = useAuth();

  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getCancelWaitSec = () => {
    if (!order || !order.created_at) return 0;
    const elapsed = Math.floor((now - new Date(order.created_at).getTime()) / 1000);
    return Math.max(0, 30 - elapsed);
  };

  const isAdmin = !!admin;

  const fetchOrder = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch(`/api/p2p/order/${id}`, {}, isAdmin);
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Order not found');
      }
      setOrder(data.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const displayUid = order ? (order.universal_id || `#${order.id}`) : '';

  const handleCopyTxId = () => {
    if (!order) return;
    navigator.clipboard.writeText(displayUid);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAction = async (actionType) => {
    setActionLoading(true);
    setError('');
    setActionMsg('');
    try {
      const res = await authFetch(`/api/p2p/order/${id}/action`, {
        method: 'POST',
        body: JSON.stringify({ action: actionType })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Action failed');
      }

      setActionMsg(data.message || 'Action updated');
      await fetchOrder();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelExchange = async () => {
    setActionLoading(true);
    setActionMsg('');
    setError('');
    try {
      const res = await authFetch(`/api/exchange/${order?.id || id}/cancel`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setActionMsg('Cancellation request submitted. Awaiting admin approval...');
        await fetchOrder();
      } else {
        setError(data.message || 'Failed to cancel exchange order');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <div className="container" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading order details...</div>;
  }

  if (error || !order) {
    return (
      <div className="container" style={{ padding: '60px 16px', display: 'flex', justifyContent: 'center' }}>
        <div className="glass-panel" style={{ padding: '36px', textAlign: 'center', maxWidth: '440px' }}>
          <AlertCircle size={40} color="#ef4444" style={{ marginBottom: '12px' }} />
          <h3>Error Loading Order</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '8px' }}>{error || 'Order unavailable'}</p>
          <Link to={isAdmin ? "/admin/dashboard" : "/my-orders"} className="btn btn-secondary" style={{ marginTop: '20px' }}>
            <ArrowLeft size={16} /> Back to {isAdmin ? 'Admin Dashboard' : 'My Orders'}
          </Link>
        </div>
      </div>
    );
  }

  const isBuyer = user && order.buyer_id === user.id;
  const isSeller = user && order.seller_id === user.id;
  const totalValue = order.amount * order.price;
  const isExchangeOrder = order.order_type === 'EXCHANGE';

  // ==================================================
  // RENDER DIRECT EXCHANGE INVOICE RECEIPT VIEW
  // ==================================================
  if (isExchangeOrder) {
    return (
      <div className="container animate-fade-in" style={{ padding: '32px 16px', maxWidth: '680px' }}>
        
        {/* Back Link */}
        <Link to={isAdmin ? "/admin/dashboard" : "/my-orders"} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', textDecoration: 'none', marginBottom: '20px', fontSize: '0.9rem', fontWeight: 700 }}>
          <ArrowLeft size={16} /> Back to {isAdmin ? 'Admin Dashboard' : 'My Orders'}
        </Link>

        {actionMsg && (
          <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '12px 18px', borderRadius: '12px', color: '#10b981', fontSize: '0.9rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
            <CheckCircle2 size={18} /> {actionMsg}
          </div>
        )}

        <div className="glass-panel" style={{
          padding: '36px 32px',
          position: 'relative',
          marginBottom: '24px',
          borderTop: order.status === 'CANCELLED' ? '4px solid #ef4444' : '4px solid var(--secondary)',
          background: order.status === 'CANCELLED' ? 'rgba(239, 68, 68, 0.08)' : 'var(--bg-glass)',
          borderColor: order.status === 'CANCELLED' ? 'rgba(239, 68, 68, 0.3)' : 'var(--border-glass)'
        }}>
          
          {/* Top Invoice Header */}
          <div style={{ textAlign: 'center', marginBottom: '28px' }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '18px',
              background: 'linear-gradient(135deg, #06b6d4 0%, #10b981 100%)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px',
              boxShadow: '0 8px 24px rgba(6, 182, 212, 0.3)'
            }}>
              <ArrowLeftRight size={32} color="#fff" />
            </div>

            <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)' }}>
              Direct Exchange Receipt
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: '4px' }}>
              Universal Order ID: <strong style={{ color: 'var(--secondary)' }}>{displayUid}</strong>
            </p>

            <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'center', gap: '8px' }}>
              <OrderBadge status={order.status} />
            </div>
          </div>

          {/* Details Rows */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid var(--border-glass)' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Exchange Pair / Asset</span>
              <strong style={{ color: 'var(--text-main)' }}>eTaka Liquidity Pool</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid var(--border-glass)' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Trade Side</span>
              <strong style={{ color: isBuyer ? 'var(--secondary)' : '#10b981' }}>{isBuyer ? 'BUY' : 'SELL'}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid var(--border-glass)' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Volume Amount</span>
              <strong style={{ color: 'var(--text-main)' }}>{order.amount} Units</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid var(--border-glass)' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Execution Rate</span>
              <strong style={{ color: 'var(--text-main)' }}>${order.price.toFixed(2)}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid var(--border-glass)' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Payment System</span>
              <strong style={{ color: 'var(--text-main)' }}>{order.payment_method}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '6px' }}>
              <span style={{ color: 'var(--text-main)', fontWeight: 800, fontSize: '1.05rem' }}>Total Fiat Value</span>
              <strong style={{ color: '#10b981', fontSize: '1.3rem', fontWeight: 800 }}>${totalValue.toFixed(2)}</strong>
            </div>
          </div>

          {/* Guarantee banner */}
          <div style={{
            background: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.25)',
            borderRadius: '14px',
            padding: '16px 20px',
            color: '#10b981',
            fontSize: '0.88rem',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <ShieldCheck size={22} style={{ flexShrink: 0 }} />
            <span>Automated settlement verified via eTaka Direct Liquidity Smart Pool.</span>
          </div>

          {/* Admin Cancel Feedback Banner if present */}
          {order.cancel_feedback && (
            <div style={{
              marginTop: '16px',
              background: order.status === 'CANCELLED' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)',
              border: `1px solid ${order.status === 'CANCELLED' ? 'rgba(239, 68, 68, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`,
              borderRadius: '12px',
              padding: '12px 16px',
              color: order.status === 'CANCELLED' ? '#ef4444' : '#f59e0b',
              fontSize: '0.88rem'
            }}>
              <strong>Admin Note:</strong> {order.cancel_feedback}
            </div>
          )}

          {/* Cancel Order Action for Users */}
          {!isAdmin && order.status === 'CANCEL_REQUESTED' && (
            <div style={{ marginTop: '20px' }}>
              <button
                className="btn btn-lg"
                style={{ width: '100%', borderRadius: '12px', fontWeight: 700, background: '#374151', color: '#9ca3af', border: '1px solid #4b5563', cursor: 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                disabled
              >
                <span style={{ display: 'inline-block', animation: 'pulse 1.5s ease-in-out infinite' }}>⏳</span> Canceling... (Awaiting Admin Approval)
              </button>
            </div>
          )}

          {!isAdmin && order.status === 'PENDING' && !order.cancel_rejected && !order.cancel_feedback && (
            <div style={{ marginTop: '20px' }}>
              <button
                onClick={handleCancelExchange}
                className="btn btn-danger btn-lg"
                style={{ width: '100%', borderRadius: '12px', fontWeight: 700 }}
                disabled={actionLoading}
              >
                <XCircle size={18} /> {actionLoading ? 'Submitting Request...' : 'Cancel Exchange Order'}
              </button>
            </div>
          )}

        </div>

        {/* Payment Proof Uploader Section */}
        <ProofUploader orderId={order.id} isBuyer={isBuyer} isSeller={isSeller} />

      </div>
    );
  }

  // ==================================================
  // RENDER P2P TRADE ROOM (Full Interactive UI with Live Chat)
  // ==================================================
  return (
    <div className="container animate-fade-in" style={{ padding: '24px 16px', maxWidth: '960px' }}>
      
      {/* Back button */}
      <Link to={isAdmin ? "/admin/dashboard" : "/my-orders"} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', textDecoration: 'none', marginBottom: '20px', fontSize: '0.9rem', fontWeight: 700 }}>
        <ArrowLeft size={16} /> Back to {isAdmin ? 'Admin Dashboard' : 'My Orders'}
      </Link>

      {actionMsg && (
        <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '12px 18px', borderRadius: '12px', color: '#10b981', fontSize: '0.9rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
          <CheckCircle2 size={18} /> {actionMsg}
        </div>
      )}

      <div className="glass-panel" style={{ padding: '28px', marginBottom: '24px' }}>
        
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>P2P Trade Room</h1>
              <span className="badge badge-sent" style={{ fontSize: '0.85rem', padding: '6px 14px', background: 'rgba(99, 102, 241, 0.18)', color: 'var(--primary)', borderColor: 'rgba(99, 102, 241, 0.3)' }}>
                ID: {displayUid}
              </span>
              <OrderBadge status={order.status} />

              <button onClick={handleCopyTxId} className="btn btn-secondary btn-sm" style={{ padding: '4px 12px', fontSize: '0.78rem', borderRadius: '999px' }}>
                {copied ? <Check size={13} color="#10b981" /> : <Copy size={13} />} {copied ? 'Copied ID' : 'Copy Order ID'}
              </button>
            </div>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: '6px' }}>
              Order Type: <strong>{order.order_type}</strong> | Created: {new Date(order.created_at).toLocaleString()}
            </p>
          </div>

          <button onClick={fetchOrder} className="btn btn-secondary btn-sm" style={{ borderRadius: '999px' }}>
            <RefreshCw size={14} /> Refresh Room
          </button>
        </div>

        {/* Trade Workflow Progress Timeline */}
        <div style={{
          background: 'var(--bg-glass)',
          border: '1px solid var(--border-glass)',
          borderRadius: '16px',
          padding: '20px 24px',
          marginBottom: '28px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative' }}>
            <div style={{ textAlign: 'center', flex: 1 }}>
              <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: 'var(--primary)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, marginBottom: '6px', fontSize: '0.9rem' }}>1</div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>Order Placed</div>
            </div>

            <div style={{ textAlign: 'center', flex: 1 }}>
              <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: ['PAYMENT_SENT', 'PAYMENT_CONFIRMED', 'SETTLED'].includes(order.status) ? 'var(--secondary)' : 'var(--border-glass)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: ['PAYMENT_SENT', 'PAYMENT_CONFIRMED', 'SETTLED'].includes(order.status) ? '#fff' : 'var(--text-muted)', fontWeight: 800, marginBottom: '6px', fontSize: '0.9rem' }}>2</div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>Payment Sent</div>
            </div>

            <div style={{ textAlign: 'center', flex: 1 }}>
              <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: ['PAYMENT_CONFIRMED', 'SETTLED'].includes(order.status) ? '#10b981' : 'var(--border-glass)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: ['PAYMENT_CONFIRMED', 'SETTLED'].includes(order.status) ? '#fff' : 'var(--text-muted)', fontWeight: 800, marginBottom: '6px', fontSize: '0.9rem' }}>3</div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>Trade Settled</div>
            </div>
          </div>
        </div>

        {/* Trade Details Summary */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '24px' }}>
          <div style={{ background: 'var(--bg-glass)', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 700 }}>Buyer Account</span>
            <div style={{ fontWeight: 800, marginTop: '2px', color: 'var(--secondary)' }}>{order.buyer_username || 'System Exchange'}</div>
          </div>

          <div style={{ background: 'var(--bg-glass)', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 700 }}>Seller Account</span>
            <div style={{ fontWeight: 800, marginTop: '2px', color: '#10b981' }}>{order.seller_username || 'System Exchange'}</div>
          </div>

          <div style={{ background: 'var(--bg-glass)', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 700 }}>Payment Method</span>
            <div style={{ fontWeight: 800, marginTop: '2px', color: 'var(--text-main)' }}>{order.payment_method}</div>
          </div>

          <div style={{ background: 'var(--bg-glass)', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 700 }}>Total Fiat Value</span>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: '2px', color: '#10b981' }}>${totalValue.toFixed(2)}</div>
          </div>
        </div>

        {/* Trade Actions */}
        {!isAdmin && (
          <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '20px' }}>
            {order.status === 'EXECUTED' ? (
              <div style={{ background: 'rgba(6, 182, 212, 0.15)', border: '1px solid rgba(6, 182, 212, 0.3)', padding: '16px', borderRadius: '12px', color: '#06b6d4', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 700 }}>
                <CheckCircle2 size={22} /> <span><strong>Exchange Order Executed!</strong> Direct currency exchange completed successfully.</span>
              </div>
            ) : order.status === 'PAYMENT_CONFIRMED' ? (
              <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '16px', borderRadius: '12px', color: '#10b981', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 700 }}>
                <CheckCircle2 size={22} /> <span><strong>Payment Confirmed!</strong> Trade completed successfully.</span>
              </div>
            ) : order.status === 'SETTLED' ? (
              <div style={{ background: 'rgba(16, 185, 129, 0.18)', border: '1px solid rgba(16, 185, 129, 0.4)', padding: '16px', borderRadius: '12px', color: '#10b981', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 700 }}>
                <CheckCircle2 size={22} /> <span><strong>Order Settled by Admin!</strong> Escrow funds released via admin intervention.</span>
              </div>
            ) : order.status === 'IN_APPEAL' ? (
              <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '18px', borderRadius: '14px', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '14px' }}>
                <AlertTriangle size={26} style={{ flexShrink: 0 }} />
                <div>
                  <strong style={{ fontSize: '1rem' }}>ORDER IS CURRENTLY IN APPEAL</strong>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    An appeal has been triggered for Order <strong>{displayUid}</strong>. Platform Admin has been notified and will intervene in the chat below.
                  </div>
                </div>
              </div>
            ) : (
              <div>
                {isBuyer && order.status === 'PENDING' && (
                  <div style={{ marginBottom: '16px' }}>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '12px', fontSize: '0.9rem' }}>
                      Please transfer <strong>${totalValue.toFixed(2)}</strong> via <strong>{order.payment_method}</strong>, upload proof below, then click:
                    </p>
                    <button onClick={() => handleAction('payment_sent')} className="btn btn-primary btn-lg" style={{ width: '100%', borderRadius: '10px' }} disabled={actionLoading}>
                      <Send size={18} /> {actionLoading ? 'Updating Status...' : 'I Have Sent Payment'}
                    </button>
                  </div>
                )}

                {isSeller && order.status === 'PAYMENT_SENT' && (
                  <div style={{ marginBottom: '16px' }}>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '12px', fontSize: '0.9rem' }}>
                      The buyer has marked payment as sent. Once you verify proof below and check your account:
                    </p>
                    <button onClick={() => handleAction('confirm_payment')} className="btn btn-success btn-lg" style={{ width: '100%', borderRadius: '10px' }} disabled={actionLoading}>
                      <CheckCircle2 size={18} /> {actionLoading ? 'Settling...' : 'Confirm Payment & Release Funds'}
                    </button>
                  </div>
                )}

                {/* Dispute / Call Admin Buttons */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '14px' }}>
                  <button 
                    onClick={() => handleAction('appeal')} 
                    className="btn btn-danger btn-sm" 
                    style={{ borderRadius: '10px' }}
                    disabled={actionLoading}
                  >
                    <AlertTriangle size={15} /> Raise Appeal / Dispute
                  </button>

                  <button 
                    onClick={() => handleAction('call_admin')} 
                    className="btn btn-amber btn-sm" 
                    style={{ borderRadius: '10px' }}
                    disabled={actionLoading}
                  >
                    <PhoneCall size={15} /> Call Admin
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Grid: Payment Proof Gallery + Live Chat */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        <ProofUploader orderId={order.id} isBuyer={isBuyer} isSeller={isSeller} />
        <ChatBox orderId={order.id} />
      </div>

    </div>
  );
}

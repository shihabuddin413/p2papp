import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { X, Trash2 } from 'lucide-react';

export default function SingleOfferModal({ offerId, onClose, onRefresh }) {
  const [offer, setOffer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const { authFetch } = useAuth();

  React.useEffect(() => {
    const fetchOffer = async () => {
      try {
        const res = await authFetch(`/api/admin/offers/${offerId}`, {}, true);
        const data = await res.json();
        if (data.success) {
          setOffer(data.offer);
        } else {
          setError(data.message);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchOffer();
  }, [offerId]);

  const handleDeactivate = async () => {
    setActionLoading(true);
    try {
      const res = await authFetch(`/api/admin/offers/${offerId}`, { method: 'DELETE' }, true);
      const data = await res.json();
      if (data.success) {
        onRefresh();
        onClose();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(12px)',
      zIndex: 250,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px'
    }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '460px', padding: '28px', position: 'relative' }}>
        
        <button 
          onClick={onClose} 
          style={{ position: 'absolute', right: '16px', top: '16px', background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer' }}
        >
          <X size={20} />
        </button>

        <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '20px', color: 'var(--text-main)' }}>
          Offer Detail Inspector #{offerId}
        </h3>

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading offer details...</div>
        ) : error || !offer ? (
          <div style={{ color: '#ef4444', padding: '20px', textAlign: 'center' }}>{error || 'Offer not found'}</div>
        ) : (
          <div>
            <div style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-glass)', padding: '16px', borderRadius: '12px', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Offer Status</span>
                <span className={`badge ${offer.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'}`}>
                  {offer.status}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Creator</span>
                <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{offer.username} (ID: {offer.user_id})</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Type</span>
                <span className={`badge ${offer.type === 'BUY' ? 'badge-buy' : 'badge-sell'}`}>{offer.type}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Amount</span>
                <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{offer.amount} Units</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Price per Unit</span>
                <span style={{ fontWeight: 600, color: 'var(--secondary)' }}>${offer.price.toFixed(2)}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Payment Method</span>
                <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{offer.payment_method}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Created At</span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{new Date(offer.created_at).toLocaleString()}</span>
              </div>
            </div>

            {offer.status === 'ACTIVE' && (
              <button onClick={handleDeactivate} className="btn btn-danger" style={{ width: '100%' }} disabled={actionLoading}>
                <Trash2 size={16} /> {actionLoading ? 'Deactivating...' : 'Deactivate Offer'}
              </button>
            )}
          </div>
        )}

      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Tag, PlusCircle, ArrowLeft, RefreshCw, XCircle, ExternalLink, Wallet, AlertCircle, ShieldAlert, CheckCircle, Clock, Filter, ChevronDown, CheckCircle2 } from 'lucide-react';

export default function MyOffers() {
  const navigate = useNavigate();
  const { user, authFetch } = useAuth();

  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const fetchMyOffers = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch('/api/p2p/my-offers');
      const data = await res.json();
      if (data.success) {
        setOffers(data.offers || []);
      } else {
        setError(data.message || 'Unable to load offers');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchMyOffers();
  }, [user]);

  const handleCancelOffer = async (offerId) => {
    if (!window.confirm('Are you sure you want to cancel this active P2P offer?')) return;
    setCancellingId(offerId);
    setError('');
    try {
      const res = await authFetch(`/api/p2p/my-offers/${offerId}/cancel`, {
        method: 'PUT'
      });
      const data = await res.json();
      if (data.success) {
        fetchMyOffers();
      } else {
        setError(data.message || 'Failed to cancel offer');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  const filterOptions = [
    { key: 'ALL', label: 'All Offers', count: offers.length, badge: '📁' },
    { key: 'ACTIVE', label: 'Active Listings', count: offers.filter(o => o.status === 'ACTIVE').length, badge: '🟢' },
    { key: 'INTRADE', label: 'In Trade', count: offers.filter(o => o.status === 'IN_TRADE' || o.status === 'INACTIVE').length, badge: '🔵' },
    { key: 'COMPLETED', label: 'Completed', count: offers.filter(o => o.status === 'COMPLETED').length, badge: '✨' },
    { key: 'CANCELLED', label: 'Cancelled', count: offers.filter(o => o.status === 'CANCELLED').length, badge: '⚪' },
  ];

  const currentOption = filterOptions.find(o => o.key === filter) || filterOptions[0];

  const filteredOffers = offers.filter(o => {
    if (filter === 'ACTIVE') return o.status === 'ACTIVE';
    if (filter === 'INTRADE') return o.status === 'IN_TRADE' || o.status === 'INACTIVE';
    if (filter === 'COMPLETED') return o.status === 'COMPLETED';
    if (filter === 'CANCELLED') return o.status === 'CANCELLED';
    return true;
  });

  return (
    <div className="container animate-fade-in" style={{ padding: '24px 16px 80px', maxWidth: '880px' }}>
      
      {/* Top Header Navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button 
            onClick={() => navigate(-1)} 
            className="btn btn-secondary btn-sm"
            style={{ borderRadius: '999px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <ArrowLeft size={16} /> Back
          </button>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0, lineHeight: 1.2, color: 'var(--text-main)' }}>
              My Posted P2P Offers
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: '2px' }}>
              Manage active listings and inspect in-trade or completed market offers
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={fetchMyOffers} className="btn btn-secondary btn-sm" style={{ borderRadius: '999px' }}>
            <RefreshCw size={14} /> Refresh
          </button>
          <Link to="/create-offer" className="btn btn-primary btn-sm" style={{ borderRadius: '999px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <PlusCircle size={16} /> Post New Offer
          </Link>
        </div>
      </div>

      {error && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.15)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          borderRadius: '12px',
          padding: '12px 18px',
          color: '#ef4444',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <AlertCircle size={18} /> {error}
        </div>
      )}

      {/* Desktop Filter Pills */}
      <div className="desktop-filter-pills" style={{ gap: '8px', marginBottom: '20px' }}>
        {filterOptions.map((opt) => (
          <button 
            key={opt.key}
            onClick={() => setFilter(opt.key)} 
            className={`btn btn-sm ${filter === opt.key ? 'btn-primary' : 'btn-secondary'}`}
            style={{ borderRadius: '999px', whiteSpace: 'nowrap' }}
          >
            <span>{opt.badge}</span> {opt.label} ({opt.count})
          </button>
        ))}
      </div>

      {/* Custom Mobile Glass Filter Menu */}
      <div className="mobile-filter-select" style={{ marginBottom: '20px', position: 'relative' }}>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="glass-panel"
          style={{
            width: '100%',
            padding: '12px 16px',
            borderRadius: '14px',
            display: 'flex',
            justify: 'space-between',
            alignItems: 'center',
            background: 'var(--bg-glass)',
            border: '1px solid var(--border-glass)',
            cursor: 'pointer'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Filter size={18} color="var(--primary)" />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>Filter Category</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>{currentOption.badge}</span>
                <span>{currentOption.label}</span>
                <span className="badge badge-sent" style={{ fontSize: '0.72rem', padding: '2px 8px' }}>{currentOption.count}</span>
              </div>
            </div>
          </div>

          <ChevronDown 
            size={20} 
            color="var(--text-muted)" 
            style={{ transform: mobileMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.25s ease' }} 
          />
        </button>

        {/* Custom Popover Glass Menu */}
        {mobileMenuOpen && (
          <div 
            className="glass-panel animate-fade-in"
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              left: 0,
              right: 0,
              zIndex: 99,
              padding: '8px',
              borderRadius: '16px',
              boxShadow: '0 12px 30px rgba(0, 0, 0, 0.4)',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-glass)',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px'
            }}
          >
            {filterOptions.map((opt) => {
              const isSelected = filter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    setFilter(opt.key);
                    setMobileMenuOpen(false);
                  }}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: 'none',
                    background: isSelected ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                    color: isSelected ? 'var(--primary)' : 'var(--text-main)',
                    display: 'flex',
                    justify: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer',
                    fontWeight: isSelected ? 800 : 600,
                    fontSize: '0.9rem',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span>{opt.badge}</span>
                    <span>{opt.label}</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="badge badge-pending" style={{ fontSize: '0.72rem', padding: '2px 8px' }}>{opt.count}</span>
                    {isSelected && <CheckCircle2 size={16} color="var(--primary)" />}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Offers Cards Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>Loading your P2P offers...</div>
      ) : filteredOffers.length === 0 ? (
        <div className="glass-panel" style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Tag size={48} color="var(--text-muted)" style={{ marginBottom: '12px' }} />
          <h3>No offers found</h3>
          <p style={{ marginTop: '6px', fontSize: '0.9rem' }}>You have no posted offers under this filter.</p>
          <Link to="/create-offer" className="btn btn-primary" style={{ marginTop: '20px', borderRadius: '999px' }}>
            <PlusCircle size={16} /> Post a New P2P Offer
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '18px' }}>
          {filteredOffers.map((offer) => {
            const isActive = offer.status === 'ACTIVE';
            const isInTrade = offer.status === 'IN_TRADE' || offer.status === 'INACTIVE';
            const isCompleted = offer.status === 'COMPLETED';
            const isCancelled = offer.status === 'CANCELLED';

            return (
              <div 
                key={offer.id} 
                className="glass-panel" 
                style={{ 
                  padding: '20px', 
                  borderRadius: '16px', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  justify: 'space-between',
                  border: isActive ? '1px solid rgba(16, 185, 129, 0.4)' : isInTrade ? '1px solid rgba(2, 132, 199, 0.3)' : isCompleted ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid var(--border-glass)',
                  opacity: isCancelled ? 0.75 : 1
                }}
              >
                <div>
                  {/* Top Bar: ID & Badges */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-main)' }}>Offer #{offer.id}</span>
                      <span className={`badge ${offer.type === 'BUY' ? 'badge-buy' : 'badge-sell'}`}>
                        {offer.type}
                      </span>
                    </div>

                    {/* Status Badge */}
                    {isActive && (
                      <span className="badge badge-active" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />
                        ACTIVE
                      </span>
                    )}

                    {isInTrade && (
                      <span className="badge badge-sent" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12} /> IN TRADE
                      </span>
                    )}

                    {isCompleted && (
                      <span className="badge badge-settled" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircle size={12} /> COMPLETED
                      </span>
                    )}

                    {isCancelled && (
                      <span className="badge badge-cancelled" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        CANCELLED
                      </span>
                    )}
                  </div>

                  {/* Pricing Details Panel */}
                  <div style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-glass)', padding: '14px 16px', borderRadius: '12px', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Amount Offered</span>
                      <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>{offer.amount} Units</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Price / Unit</span>
                      <span style={{ fontWeight: 600, color: 'var(--secondary)' }}>${offer.price.toFixed(2)}</span>
                    </div>

                    <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '6px', marginTop: '6px', display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Total Value</span>
                      <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#10b981' }}>
                        ${(offer.amount * offer.price).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Payment Method */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: '16px' }}>
                    <Wallet size={14} color="#6366f1" />
                    <span>Payment: <strong style={{ color: 'var(--text-main)' }}>{offer.payment_method}</strong></span>
                  </div>
                </div>

                {/* Footer Controls */}
                <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  {isActive ? (
                    <button 
                      onClick={() => handleCancelOffer(offer.id)} 
                      className="btn btn-secondary btn-sm"
                      style={{ width: '100%', borderRadius: '10px', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                      disabled={cancellingId === offer.id}
                    >
                      <XCircle size={14} /> {cancellingId === offer.id ? 'Cancelling...' : 'Cancel Offer'}
                    </button>
                  ) : (isInTrade || isCompleted) && offer.order_id ? (
                    <Link 
                      to={`/order/${offer.order_id}`} 
                      className="btn btn-primary btn-sm"
                      style={{ width: '100%', borderRadius: '10px', justifyContent: 'center' }}
                    >
                      <ExternalLink size={14} /> Inspect Trade Order ({offer.order_universal_id || `#${offer.order_id}`}) →
                    </Link>
                  ) : (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center', width: '100%', fontStyle: 'italic' }}>
                      Offer Inactive (Read Only)
                    </div>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}

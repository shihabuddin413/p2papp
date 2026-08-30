import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { TrendingUp, PlusCircle, ArrowUpRight, ArrowDownRight, RefreshCw, AlertCircle, Wallet } from 'lucide-react';

export default function P2PHome() {
  const [offers, setOffers] = useState([]);
  const [rates, setRates] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [actionError, setActionError] = useState('');
  const [takingId, setTakingId] = useState(null);

  const { user, authFetch } = useAuth();
  const navigate = useNavigate();

  const fetchData = async () => {
    setLoading(true);
    setActionError('');
    try {
      const [offersRes, ratesRes] = await Promise.all([
        fetch('/api/p2p/offers'),
        fetch('/api/exchange/rates')
      ]);
      const offersData = await offersRes.json();
      const ratesData = await ratesRes.json();

      if (offersData.success) setOffers(offersData.offers);
      if (ratesData.success) setRates(ratesData.rates);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleTakeOffer = async (offerId) => {
    setActionError('');
    setTakingId(offerId);
    try {
      const res = await authFetch('/api/p2p/take-offer', {
        method: 'POST',
        body: JSON.stringify({ offer_id: offerId })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Unable to take offer');
      }

      navigate(`/order/${data.orderId}`);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setTakingId(null);
    }
  };

  const filteredOffers = offers.filter(o => {
    if (filter === 'BUY') return o.type === 'BUY';
    if (filter === 'SELL') return o.type === 'SELL';
    return true;
  });

  return (
    <div className="container animate-fade-in" style={{ padding: '24px 16px' }}>
      
      {/* Header Banner - Single Row Inline Icon & Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #6366f1 0%, #06b6d4 100%)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: '0 4px 14px rgba(99, 102, 241, 0.3)'
          }}>
            <TrendingUp size={22} color="#fff" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.45rem', fontWeight: 800, margin: 0, lineHeight: 1.2, color: 'var(--text-main)' }}>P2P Marketplace</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: '2px', lineHeight: 1.3 }}>
              Trade directly with peer sellers and buyers worldwide
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={fetchData} className="btn btn-secondary btn-sm" style={{ borderRadius: '999px' }}>
            <RefreshCw size={14} /> Refresh
          </button>
          <Link to="/create-offer" className="btn btn-primary btn-sm" style={{ borderRadius: '999px' }}>
            <PlusCircle size={16} /> Post Offer
          </Link>
        </div>
      </div>

      {/* Live Market Rates Card */}
      {rates && (
        <div className="glass-panel" style={{ padding: '18px 22px', marginBottom: '28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', borderColor: 'var(--border-glass)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(6, 182, 212, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={20} color="#06b6d4" />
            </div>
            <div>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }}>Official Exchange Index</span>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>Market Reference Rates</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <ArrowDownRight size={20} color="#10b981" />
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>BUY RATE</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#10b981' }}>${rates.buy_rate.toFixed(2)}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <ArrowUpRight size={20} color="#ef4444" />
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>SELL RATE</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ef4444' }}>${rates.sell_rate.toFixed(2)}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error alert */}
      {actionError && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.15)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          borderRadius: '12px',
          padding: '14px 20px',
          color: '#ef4444',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <AlertCircle size={20} /> {actionError}
        </div>
      )}

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
        <button 
          onClick={() => setFilter('ALL')} 
          className={`btn btn-sm ${filter === 'ALL' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ borderRadius: '999px' }}
        >
          All Offers ({offers.length})
        </button>
        <button 
          onClick={() => setFilter('BUY')} 
          className={`btn btn-sm ${filter === 'BUY' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ borderRadius: '999px' }}
        >
          Buy Offers ({offers.filter(o => o.type === 'BUY').length})
        </button>
        <button 
          onClick={() => setFilter('SELL')} 
          className={`btn btn-sm ${filter === 'SELL' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ borderRadius: '999px' }}
        >
          Sell Offers ({offers.filter(o => o.type === 'SELL').length})
        </button>
      </div>

      {/* Offers List Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>Loading active offers...</div>
      ) : filteredOffers.length === 0 ? (
        <div className="glass-panel" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <h3>No active offers available</h3>
          <p style={{ marginTop: '8px' }}>Be the first to post a buy or sell offer!</p>
          <Link to="/create-offer" className="btn btn-primary" style={{ marginTop: '20px', borderRadius: '999px' }}>
            <PlusCircle size={16} /> Create Offer
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
          {filteredOffers.map((offer) => {
            const isMyOffer = user && offer.user_id === user.id;

            return (
              <div key={offer.id} className="glass-panel glass-panel-interactive" style={{ padding: '22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                
                <div>
                  {/* Top Bar: User & Type */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--bg-glass)', border: '1px solid var(--border-glass)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem', color: 'var(--text-main)' }}>
                        {offer.username ? offer.username[0].toUpperCase() : 'U'}
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>{offer.username}</span>
                      {isMyOffer && <span className="badge badge-pending" style={{ fontSize: '0.65rem' }}>Your Offer</span>}
                    </div>

                    <span className={`badge ${offer.type === 'BUY' ? 'badge-buy' : 'badge-sell'}`}>
                      {offer.type}
                    </span>
                  </div>

                  {/* Pricing Details */}
                  <div style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-glass)', padding: '16px', borderRadius: '12px', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Amount</span>
                      <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)' }}>{offer.amount} Units</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Price / Unit</span>
                      <span style={{ fontWeight: 600, color: 'var(--secondary)' }}>${offer.price.toFixed(2)}</span>
                    </div>

                    <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '8px', display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Total Value</span>
                      <span style={{ fontWeight: 800, fontSize: '1.1rem', color: '#10b981' }}>
                        ${(offer.amount * offer.price).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Payment Method */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '20px' }}>
                    <Wallet size={14} color="#6366f1" />
                    <span>Payment: <strong style={{ color: 'var(--text-main)' }}>{offer.payment_method}</strong></span>
                  </div>
                </div>

                {/* Take offer action */}
                <div>
                  {isMyOffer ? (
                    <button className="btn btn-secondary" style={{ width: '100%', opacity: 0.6, cursor: 'not-allowed', borderRadius: '10px' }} disabled>
                      Your Active Offer
                    </button>
                  ) : (
                    <button 
                      onClick={() => handleTakeOffer(offer.id)} 
                      className={`btn ${offer.type === 'BUY' ? 'btn-success' : 'btn-primary'}`} 
                      style={{ width: '100%', borderRadius: '10px' }}
                      disabled={takingId === offer.id}
                    >
                      {takingId === offer.id ? 'Initiating Trade...' : offer.type === 'BUY' ? 'Sell to User' : 'Buy from User'}
                    </button>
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

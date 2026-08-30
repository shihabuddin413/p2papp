import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowLeftRight, AlertCircle } from 'lucide-react';

export default function DirectExchange() {
  const [rates, setRates] = useState(null);
  const [side, setSide] = useState('BUY');
  const [amount, setAmount] = useState('100');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { authFetch } = useAuth();
  const navigate = useNavigate();

  const fetchRates = async () => {
    try {
      const res = await fetch('/api/exchange/rates');
      const data = await res.json();
      if (data.success) {
        setRates(data.rates);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchRates();
  }, []);

  const numAmount = parseFloat(amount) || 0;
  const currentRate = rates ? (side === 'BUY' ? rates.buy_rate : rates.sell_rate) : 0;
  const totalPayout = numAmount * currentRate;

  const handleExchange = async (e) => {
    e.preventDefault();
    setError('');

    if (numAmount <= 0) {
      setError('Amount must be greater than zero');
      return;
    }

    setLoading(true);

    try {
      const res = await authFetch('/api/exchange/create', {
        method: 'POST',
        body: JSON.stringify({ side, amount: numAmount })
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Unable to execute direct exchange order');
      }

      navigate(`/order/${data.orderId}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '24px 16px', display: 'flex', justifyContent: 'center' }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '520px', padding: '28px' }}>
        
        {/* Single Row Inline Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #06b6d4 0%, #10b981 100%)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: '0 4px 14px rgba(6, 182, 212, 0.3)'
          }}>
            <ArrowLeftRight size={22} color="#fff" />
          </div>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', margin: 0, lineHeight: 1.2 }}>
              Instant Direct Exchange
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: '3px', lineHeight: 1.3 }}>
              Instant conversion at automated system rates
            </p>
          </div>
        </div>

        {/* System Rates Summary Box */}
        {rates && (
          <div style={{
            background: 'var(--bg-glass)',
            border: '1px solid var(--border-glass)',
            borderRadius: '12px',
            padding: '14px 18px',
            marginBottom: '24px',
            display: 'flex',
            justifyContent: 'space-around',
            alignItems: 'center'
          }}>
            <div style={{ textAlign: 'center', flex: 1 }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>System Buy Rate</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#10b981', marginTop: '2px' }}>${rates.buy_rate.toFixed(2)}</div>
            </div>
            <div style={{ width: '1px', height: '28px', background: 'var(--border-glass)', margin: '0 8px' }}></div>
            <div style={{ textAlign: 'center', flex: 1 }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>System Sell Rate</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ef4444', marginTop: '2px' }}>${rates.sell_rate.toFixed(2)}</div>
            </div>
          </div>
        )}

        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '8px',
            padding: '12px',
            color: '#ef4444',
            fontSize: '0.88rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '20px'
          }}>
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <form onSubmit={handleExchange}>
          {/* Action Side Selector */}
          <div className="form-group">
            <label className="form-label">Exchange Direction</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button
                type="button"
                className={`btn ${side === 'BUY' ? 'btn-success' : 'btn-secondary'}`}
                onClick={() => setSide('BUY')}
                style={{ padding: '12px', borderRadius: '10px', fontWeight: 800, fontSize: '1rem' }}
              >
                BUY
              </button>
              <button
                type="button"
                className={`btn ${side === 'SELL' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSide('SELL')}
                style={{ padding: '12px', borderRadius: '10px', fontWeight: 800, fontSize: '1rem' }}
              >
                SELL
              </button>
            </div>
          </div>

          {/* Amount input */}
          <div className="form-group">
            <label className="form-label">Quantity to {side}</label>
            <input
              type="number"
              step="any"
              className="form-input"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              required
            />
          </div>

          {/* Rate & Live Payout Display */}
          <div style={{
            background: 'var(--bg-glass)',
            border: '1px solid var(--border-glass)',
            borderRadius: '12px',
            padding: '18px',
            margin: '20px 0 24px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.85rem' }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Applicable Rate</span>
              <span style={{ fontWeight: 600, color: 'var(--secondary)' }}>${currentRate.toFixed(2)} / unit</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 600 }}>Estimated Total</span>
              <span style={{ fontSize: '1.4rem', fontWeight: 800, color: '#10b981' }}>
                ${totalPayout.toFixed(2)}
              </span>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', borderRadius: '10px' }} disabled={loading}>
            {loading ? 'Creating Order...' : `Execute ${side} Order`}
          </button>
        </form>

      </div>
    </div>
  );
}

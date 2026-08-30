import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PlusCircle, AlertCircle, DollarSign, Layers, CreditCard, ChevronDown, CheckCircle2 } from 'lucide-react';

export default function CreateOffer() {
  const [type, setType] = useState('BUY');
  const [amount, setAmount] = useState('');
  const [price, setPrice] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('bKash');
  const [paymentDropdownOpen, setPaymentDropdownOpen] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { authFetch } = useAuth();
  const navigate = useNavigate();

  const numAmount = parseFloat(amount) || 0;
  const numPrice = parseFloat(price) || 0;
  const totalValue = numAmount * numPrice;

  const paymentOptions = [
    { key: 'bKash', label: 'bKash Mobile Banking', icon: '⚡' },
    { key: 'Nagad', label: 'Nagad Digital Wallet', icon: '📱' },
    { key: 'Rocket', label: 'DBBL Rocket', icon: '🚀' },
    { key: 'Bank Transfer', label: 'Bank Transfer (SEPA / Wire)', icon: '🏦' },
    { key: 'Revolut', label: 'Revolut Direct', icon: '💳' },
    { key: 'PayPal', label: 'PayPal', icon: '🅿️' },
    { key: 'Wise', label: 'Wise (TransferWise)', icon: '🌐' },
    { key: 'Crypto Transfer', label: 'Crypto Transfer (USDT)', icon: '🪙' },
  ];

  const currentPayment = paymentOptions.find(p => p.key === paymentMethod) || paymentOptions[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (numAmount <= 0 || numPrice <= 0) {
      setError('Amount and price must be greater than zero');
      return;
    }

    setLoading(true);

    try {
      const res = await authFetch('/api/p2p/offers', {
        method: 'POST',
        body: JSON.stringify({
          type,
          amount: numAmount,
          price: numPrice,
          payment_method: paymentMethod
        })
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to post offer');
      }

      navigate('/p2p');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '24px 16px 80px', display: 'flex', justifyContent: 'center' }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '520px', padding: '28px' }}>
        
        {/* Single Row Inline Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px' }}>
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
            <PlusCircle size={22} color="#fff" />
          </div>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', margin: 0, lineHeight: 1.2 }}>
              Create P2P Offer
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: '3px', lineHeight: 1.3 }}>
              List your currency offer on the public marketplace
            </p>
          </div>
        </div>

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

        <form onSubmit={handleSubmit}>
          {/* Offer Type Tabs */}
          <div className="form-group">
            <label className="form-label">I want to</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button
                type="button"
                className={`btn ${type === 'BUY' ? 'btn-success' : 'btn-secondary'}`}
                onClick={() => setType('BUY')}
                style={{ padding: '12px', borderRadius: '10px', fontWeight: 800, fontSize: '1rem' }}
              >
                BUY
              </button>
              <button
                type="button"
                className={`btn ${type === 'SELL' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setType('SELL')}
                style={{ padding: '12px', borderRadius: '10px', fontWeight: 800, fontSize: '1rem' }}
              >
                SELL
              </button>
            </div>
          </div>

          {/* Amount */}
          <div className="form-group">
            <label className="form-label">Amount (Units)</label>
            <div style={{ position: 'relative' }}>
              <input
                type="number"
                step="any"
                className="form-input"
                placeholder="e.g. 100"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                style={{ paddingLeft: '40px' }}
              />
              <Layers size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '14px' }} />
            </div>
          </div>

          {/* Unit Price */}
          <div className="form-group">
            <label className="form-label">Price per Unit ($)</label>
            <div style={{ position: 'relative' }}>
              <input
                type="number"
                step="any"
                className="form-input"
                placeholder="e.g. 0.85"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
                style={{ paddingLeft: '40px' }}
              />
              <DollarSign size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '14px' }} />
            </div>
          </div>

          {/* CUSTOM PAYMENT METHOD DROPDOWN (Fixed Clean Layout) */}
          <div className="form-group" style={{ position: 'relative' }}>
            <label className="form-label">Payment Method</label>
            <button
              type="button"
              onClick={() => setPaymentDropdownOpen(!paymentDropdownOpen)}
              className="form-input"
              style={{
                width: '100%',
                padding: '10px 14px',
                display: 'flex',
                justify: 'space-between',
                alignItems: 'center',
                cursor: 'pointer',
                textAlign: 'left',
                borderRadius: '10px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden' }}>
                <CreditCard size={18} color="var(--primary)" />
                <span style={{ fontSize: '1.05rem' }}>{currentPayment.icon}</span>
                <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.92rem' }}>{currentPayment.label}</span>
              </div>

              <ChevronDown 
                size={18} 
                color="var(--text-muted)" 
                style={{ transform: paymentDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.25s ease' }} 
              />
            </button>

            {/* Custom Payment Popover Sheet */}
            {paymentDropdownOpen && (
              <div 
                className="glass-panel animate-fade-in"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  right: 0,
                  zIndex: 99,
                  padding: '8px',
                  borderRadius: '14px',
                  maxHeight: '260px',
                  overflowY: 'auto',
                  boxShadow: '0 12px 30px rgba(0, 0, 0, 0.4)',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-glass)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px'
                }}
              >
                {paymentOptions.map((opt) => {
                  const isSelected = paymentMethod === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(opt.key);
                        setPaymentDropdownOpen(false);
                      }}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: 'none',
                        background: isSelected ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                        color: isSelected ? 'var(--primary)' : 'var(--text-main)',
                        display: 'flex',
                        justify: 'space-between',
                        alignItems: 'center',
                        cursor: 'pointer',
                        fontWeight: isSelected ? 800 : 600,
                        fontSize: '0.88rem',
                        textAlign: 'left'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '1.1rem' }}>{opt.icon}</span>
                        <span>{opt.label}</span>
                      </div>

                      {isSelected && <CheckCircle2 size={16} color="var(--primary)" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Summary Box */}
          <div style={{
            background: 'var(--bg-glass)',
            border: '1px solid var(--border-glass)',
            borderRadius: '12px',
            padding: '16px',
            margin: '20px 0 24px',
            display: 'flex',
            justify: 'space-between',
            alignItems: 'center'
          }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 600 }}>Calculated Total Value</span>
            <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#10b981' }}>
              ${totalValue.toFixed(2)}
            </span>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', borderRadius: '10px' }} disabled={loading}>
            {loading ? 'Publishing Offer...' : 'Post Offer to Market'}
          </button>
        </form>

      </div>
    </div>
  );
}

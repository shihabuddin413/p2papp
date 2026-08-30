import React from 'react';
import { Clock, Send, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';

export default function OrderBadge({ status }) {
  const dotStyle = (color) => ({
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: color,
    display: 'inline-block',
    boxShadow: `0 0 6px ${color}`
  });

  switch (status) {
    case 'PENDING':
      return (
        <span className="badge badge-pending">
          <span style={dotStyle('#d97706')} />
          <Clock size={12} /> Pending Payment
        </span>
      );
    case 'PAYMENT_SENT':
      return (
        <span className="badge badge-sent">
          <span style={dotStyle('#0284c7')} />
          <Send size={12} /> Payment Sent
        </span>
      );
    case 'PAYMENT_CONFIRMED':
      return (
        <span className="badge badge-settled">
          <span style={dotStyle('#10b981')} />
          <CheckCircle2 size={12} /> Payment Confirmed
        </span>
      );
    case 'SETTLED':
      return (
        <span className="badge badge-settled" style={{ background: 'rgba(16, 185, 129, 0.22)', borderColor: '#10b981' }}>
          <span style={dotStyle('#10b981')} />
          <CheckCircle2 size={12} /> Settled by Admin
        </span>
      );
    case 'EXECUTED':
      return (
        <span className="badge badge-settled" style={{ background: 'rgba(6, 182, 212, 0.2)', borderColor: '#06b6d4', color: '#06b6d4' }}>
          <span style={dotStyle('#06b6d4')} />
          <CheckCircle2 size={12} /> Executed
        </span>
      );
    case 'IN_APPEAL':
      return (
        <span className="badge badge-cancelled" style={{ background: 'rgba(239, 68, 68, 0.22)', borderColor: '#ef4444', color: '#f87171' }}>
          <span style={dotStyle('#ef4444')} />
          <AlertTriangle size={12} /> 🚨 In Appeal
        </span>
      );
    case 'CANCELLED':
      return (
        <span className="badge badge-cancelled">
          <span style={dotStyle('#dc2626')} />
          <XCircle size={12} /> Cancelled
        </span>
      );
    default:
      return <span className="badge badge-pending">{status}</span>;
  }
}

import React from 'react';
import type { Order } from '../types';

interface StatsProps {
  orders: Order[];
}

export const Stats: React.FC<StatsProps> = ({ orders }) => {
  const total = orders.length;
  const pending = orders.filter(o => o.status === 'PENDING').length;
  const partial = orders.filter(o => o.status === 'PARTIAL').length;
  const completed = orders.filter(o => o.status === 'COMPLETED').length;
  const discrepancy = orders.filter(o => o.status === 'COMPLETED_DISCREPANCY').length;

  return (
    <div className="grid-cols-1 grid-cols-4 animate-fade-in" style={{ marginBottom: '2rem' }}>
      {/* Total Orders Card */}
      <div className="card stat-card">
        <div className="stat-icon" style={{ backgroundColor: 'var(--primary-glow)', color: 'var(--primary)' }}>
          <svg className="icon-svg" viewBox="0 0 24 24">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <path d="M16 10a4 4 0 0 1-8 0"></path>
          </svg>
        </div>
        <div className="stat-info">
          <span className="stat-value">{total}</span>
          <span className="stat-label">Ordini Totali</span>
        </div>
      </div>

      {/* Pending Orders Card */}
      <div className="card stat-card">
        <div className="stat-icon" style={{ backgroundColor: 'rgba(14, 165, 233, 0.1)', color: 'var(--info)' }}>
          <svg className="icon-svg" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
        </div>
        <div className="stat-info">
          <span className="stat-value">{pending}</span>
          <span className="stat-label">In Attesa (0%)</span>
        </div>
      </div>

      {/* Partial Orders Card */}
      <div className="card stat-card">
        <div className="stat-icon" style={{ backgroundColor: 'var(--warning-bg)', color: 'var(--warning)' }}>
          <svg className="icon-svg" viewBox="0 0 24 24">
            <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"></path>
          </svg>
        </div>
        <div className="stat-info">
          <span className="stat-value">{partial}</span>
          <span className="stat-label">Ricezione Parziale</span>
        </div>
      </div>

      {/* Completed Orders Card */}
      <div className="card stat-card">
        <div className="stat-icon" style={{ backgroundColor: 'var(--success-bg)', color: 'var(--success)' }}>
          <svg className="icon-svg" viewBox="0 0 24 24">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
        </div>
        <div className="stat-info">
          <span className="stat-value">{completed + discrepancy}</span>
          <span className="stat-label">Chiusi ({completed} OK / {discrepancy} Diff)</span>
        </div>
      </div>
    </div>
  );
};

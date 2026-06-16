import React from 'react';
import type { Order, OrderStatus } from '../types';

interface OrderDetailsProps {
  order: Order;
  onBack: () => void;
  onReceiveClick: () => void;
  onReopenOrder: (orderId: string) => void;
}

export const OrderDetails: React.FC<OrderDetailsProps> = ({
  order,
  onBack,
  onReceiveClick,
  onReopenOrder,
}) => {
  // Calculate pricing totals
  const totalCost = order.items.reduce(
    (sum, item) => sum + (item.price ? item.price * item.orderedQuantity : 0),
    0
  );
  const totalReceivedCost = order.items.reduce(
    (sum, item) => sum + (item.price ? item.price * item.receivedQuantity : 0),
    0
  );
  const hasPricing = order.items.some(item => item.price !== undefined && item.price > 0);

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'PENDING':
        return <span className="badge badge-sent">In Attesa</span>;
      case 'PARTIAL':
        return <span className="badge badge-partial">Parziale</span>;
      case 'COMPLETED':
        return <span className="badge badge-received">Completo</span>;
      case 'COMPLETED_DISCREPANCY':
        return <span className="badge badge-discrepancy">Discrepanze</span>;
      default:
        return <span className="badge badge-draft">{status}</span>;
    }
  };

  // Compute text status for each item
  const getItemStatusInfo = (ordered: number, received: number, unit: string) => {
    const diff = received - ordered;
    if (received === 0) {
      return {
        text: `Manca tutto (${ordered} ${unit})`,
        className: 'discrepancy-none',
      };
    } else if (diff === 0) {
      return {
        text: 'Conforme',
        className: 'discrepancy-ok',
      };
    } else if (diff < 0) {
      return {
        text: `Parziale (mancano ${Math.abs(diff)} ${unit})`,
        className: 'discrepancy-missing',
      };
    } else {
      return {
        text: `In eccesso (+${diff} ${unit})`,
        className: 'discrepancy-excess',
      };
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Detail Header */}
      <div className="view-header" style={{ marginBottom: '1.5rem' }}>
        <div>
          <button className="btn btn-secondary btn-sm" onClick={onBack} style={{ marginBottom: '0.75rem' }}>
            <svg className="icon-svg" viewBox="0 0 24 24" style={{ width: '14px', height: '14px', marginRight: '4px' }}>
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
            Torna alla Dashboard
          </button>
          <h2>Dettaglio Ordine {order.code}</h2>
          <span className="view-subtitle">Registrato il {new Date(order.date).toLocaleDateString('it-IT')}</span>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {(order.status === 'COMPLETED' || order.status === 'COMPLETED_DISCREPANCY') ? (
            <button className="btn btn-secondary" onClick={() => onReopenOrder(order.id)}>
              <svg className="icon-svg" viewBox="0 0 24 24" style={{ marginRight: '4px' }}>
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"></path>
              </svg>
              Riapri Ordine
            </button>
          ) : (
            <button className="btn btn-success" onClick={onReceiveClick}>
              <svg className="icon-svg" viewBox="0 0 24 24" style={{ marginRight: '4px' }}>
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
              Ricevi Merce
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
        
        {/* Left Side: Items Table and comparison progress */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Articoli e Stato Ricezione</h3>
            
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Articolo</th>
                    <th style={{ textAlign: 'center' }}>Ordinato</th>
                    <th style={{ textAlign: 'center' }}>Ricevuto</th>
                    {hasPricing && <th style={{ textAlign: 'right' }}>Prezzo Unit.</th>}
                    {hasPricing && <th style={{ textAlign: 'right' }}>Valore Ord.</th>}
                    <th>Progresso</th>
                    <th>Stato</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => {
                    const statusInfo = getItemStatusInfo(item.orderedQuantity, item.receivedQuantity, item.unit);
                    const itemProgress = item.orderedQuantity > 0 
                      ? Math.round((item.receivedQuantity / item.orderedQuantity) * 100) 
                      : 0;

                    return (
                      <tr key={item.id}>
                        <td style={{ fontWeight: 500 }}>{item.name}</td>
                        <td style={{ textAlign: 'center' }}>{item.orderedQuantity} {item.unit}</td>
                        <td style={{ textAlign: 'center', fontWeight: 600 }}>{item.receivedQuantity} {item.unit}</td>
                        {hasPricing && (
                          <td style={{ textAlign: 'right' }}>
                            {item.price ? `${item.price.toFixed(2)} €` : '-'}
                          </td>
                        )}
                        {hasPricing && (
                          <td style={{ textAlign: 'right' }}>
                            {item.price ? `${(item.price * item.orderedQuantity).toFixed(2)} €` : '-'}
                          </td>
                        )}
                        <td>
                          <div className="progress-container" style={{ width: '120px' }}>
                            <div className="progress-track">
                              <div
                                className="progress-bar"
                                style={{
                                  width: `${Math.min(itemProgress, 100)}%`,
                                  backgroundColor: itemProgress === 0 
                                    ? 'rgba(255, 255, 255, 0.15)' 
                                    : itemProgress === 100 
                                      ? 'var(--success)' 
                                      : itemProgress < 100 
                                        ? 'var(--warning)' 
                                        : 'hsl(270, 85%, 65%)', // Over-received
                                }}
                              ></div>
                            </div>
                            <span className="progress-text">{itemProgress}%</span>
                          </div>
                        </td>
                        <td>
                          <span className={`discrepancy-status ${statusInfo.className}`}>
                            {statusInfo.text}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Receptions History */}
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Cronologia Consegne / Arrivi</h3>
            {order.receptions.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontStyle: 'italic', padding: '1rem 0' }}>
                Nessuna ricezione registrata per questo ordine.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {order.receptions.slice().reverse().map((reception, index) => {
                  const receiptNum = order.receptions.length - index;
                  return (
                    <div 
                      key={reception.id} 
                      style={{ 
                        padding: '1rem', 
                        backgroundColor: 'rgba(255, 255, 255, 0.02)', 
                        border: '1px solid var(--border-color)', 
                        borderRadius: 'var(--radius-sm)' 
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', paddingBottom: '0.5rem' }}>
                        <strong style={{ color: 'var(--primary-hover)' }}>Consegna #{receiptNum}</strong>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          {new Date(reception.date).toLocaleString('it-IT')}
                        </span>
                      </div>
                      
                      {reception.notes && (
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', fontStyle: 'italic' }}>
                          <strong>Note:</strong> {reception.notes}
                        </p>
                      )}

                      <div style={{ fontSize: '0.9rem' }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Materiale Consegnato:</div>
                        <ul style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                          {reception.items.map((entry) => {
                            const originalItem = order.items.find(i => i.id === entry.itemId);
                            return (
                              <li key={entry.itemId}>
                                <span style={{ fontWeight: 500 }}>{originalItem?.name || 'Articolo sconosciuto'}</span>: {entry.quantity} {originalItem?.unit || 'pz'}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Order Summary Card */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h3>Riepilogo Ordine</h3>
          
          <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
            <label style={{ fontSize: '0.75rem' }}>Stato Attuale</label>
            <div style={{ marginTop: '0.25rem' }}>{getStatusBadge(order.status)}</div>
          </div>

          <div>
            <label style={{ fontSize: '0.75rem' }}>Fornitore</label>
            <div style={{ fontWeight: 600, fontSize: '1.1rem', marginTop: '0.1rem' }}>{order.supplier}</div>
          </div>

          <div>
            <label style={{ fontSize: '0.75rem' }}>Codice Ordine</label>
            <div style={{ fontWeight: 600, marginTop: '0.1rem' }}>{order.code}</div>
          </div>

          {hasPricing && (
            <div>
              <label style={{ fontSize: '0.75rem' }}>Valore Economico Ordinato</label>
              <div style={{ fontWeight: 700, fontSize: '1.25rem', color: 'var(--primary-hover)', marginTop: '0.1rem' }}>
                {totalCost.toFixed(2)} €
              </div>
              <div className="help-text">Valore ricevuto finora: {totalReceivedCost.toFixed(2)} €</div>
            </div>
          )}

          {order.notes && (
            <div>
              <label style={{ fontSize: '0.75rem' }}>Note Ordine</label>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.1rem', whiteSpace: 'pre-wrap' }}>
                {order.notes}
              </p>
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem', marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            <div>Inserito il: {new Date(order.createdAt).toLocaleString('it-IT')}</div>
            {order.closedAt && (
              <div style={{ marginTop: '0.25rem', color: 'var(--success)' }}>
                Chiuso il: {new Date(order.closedAt).toLocaleString('it-IT')}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

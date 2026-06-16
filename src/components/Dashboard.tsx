import React, { useState, useRef } from 'react';
import type { Order, OrderStatus } from '../types';

interface DashboardProps {
  orders: Order[];
  onViewOrder: (orderId: string) => void;
  onReceiveOrder: (orderId: string) => void;
  onDeleteOrder: (orderId: string) => void;
  onAddOrderClick: () => void;
  onImportOrders: (importedOrders: Order[]) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  orders,
  onViewOrder,
  onReceiveOrder,
  onDeleteOrder,
  onAddOrderClick,
  onImportOrders,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filter orders based on search query and status filter
  const filteredOrders = orders.filter(order => {
    const matchesSearch =
      order.code.toLowerCase().includes(search.toLowerCase()) ||
      order.supplier.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Calculate overall reception progress for a specific order
  const calculateProgress = (order: Order) => {
    const totalOrdered = order.items.reduce((sum, item) => sum + item.orderedQuantity, 0);
    const totalReceived = order.items.reduce((sum, item) => sum + item.receivedQuantity, 0);
    return {
      ordered: totalOrdered,
      received: totalReceived,
      percent: totalOrdered > 0 ? Math.round((totalReceived / totalOrdered) * 100) : 0,
    };
  };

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

  const getProgressBarColor = (percent: number, status: OrderStatus) => {
    if (status === 'COMPLETED_DISCREPANCY') return 'var(--danger)';
    if (percent === 0) return 'rgba(255, 255, 255, 0.2)';
    if (percent < 100) return 'var(--warning)';
    if (percent === 100) return 'var(--success)';
    return 'hsl(270, 85%, 65%)'; // Over-received
  };

  // Export orders to a JSON file
  const handleExport = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(orders, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    const dateStr = new Date().toISOString().slice(0, 10);
    downloadAnchor.setAttribute('download', `backup_ordini_${dateStr}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import orders from a JSON file
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          // Simple structural validation
          const isValid = parsed.every(
            (o) => typeof o.id === 'string' && typeof o.code === 'string' && Array.isArray(o.items)
          );
          if (isValid) {
            onImportOrders(parsed);
            alert('Ordini importati correttamente!');
          } else {
            alert('File JSON non valido: struttura dell\'ordine errata.');
          }
        } else {
          alert('Il file deve contenere un array di ordini.');
        }
      } catch (err) {
        alert('Errore durante la lettura del file. Assicurati che sia un JSON valido.');
      }
    };
    reader.readAsText(file);
    // Reset file input value so same file can be loaded again if needed
    e.target.value = '';
  };

  return (
    <div className="animate-fade-in">
      <div className="view-header">
        <div className="view-title-desc">
          <h2>Elenco Ordini</h2>
          <span className="view-subtitle">Visualizza, monitora le ricezioni e inserisci nuovi ordini</span>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={handleExport} title="Esporta backup ordini in JSON">
            <svg className="icon-svg" viewBox="0 0 24 24" style={{ marginRight: '4px' }}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            Esporta
          </button>
          <button className="btn btn-secondary" onClick={handleImportClick} title="Importa backup ordini da JSON">
            <svg className="icon-svg" viewBox="0 0 24 24" style={{ marginRight: '4px' }}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="17 8 12 3 7 8"></polyline>
              <line x1="12" y1="3" x2="12" y2="15"></line>
            </svg>
            Importa
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".json"
            style={{ display: 'none' }}
          />
          <button className="btn btn-primary" onClick={onAddOrderClick}>
            <svg className="icon-svg" viewBox="0 0 24 24" style={{ marginRight: '4px' }}>
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            Nuovo Ordine
          </button>
        </div>
      </div>

      <div className="card">
        {/* Search and Filters */}
        <div className="search-bar-container">
          <div className="search-input-wrapper">
            <input
              type="text"
              placeholder="Cerca per codice ordine o fornitore..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.5rem' }}
            />
            <svg
              className="icon-svg"
              viewBox="0 0 24 24"
              style={{
                position: 'absolute',
                left: '0.85rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            >
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </div>
          <div style={{ minWidth: '200px' }}>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">Tutti gli stati</option>
              <option value="PENDING">In Attesa (0%)</option>
              <option value="PARTIAL">Ricezione Parziale</option>
              <option value="COMPLETED">Chiuso - Conforme</option>
              <option value="COMPLETED_DISCREPANCY">Chiuso - Con Discrepanze</option>
            </select>
          </div>
        </div>

        {/* Orders Table */}
        {filteredOrders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            <svg
              className="icon-svg"
              viewBox="0 0 24 24"
              style={{ width: '48px', height: '48px', marginBottom: '1rem', opacity: 0.5 }}
            >
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="8" y1="12" x2="16" y2="12"></line>
            </svg>
            <p>Nessun ordine trovato corrispondente ai criteri.</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Codice</th>
                  <th>Fornitore</th>
                  <th>Data Ordine</th>
                  <th>Stato</th>
                  <th>Progresso Ricezione</th>
                  <th style={{ textAlign: 'right' }}>Azioni</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => {
                  const progress = calculateProgress(order);
                  return (
                    <tr key={order.id}>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{order.code}</td>
                      <td>{order.supplier}</td>
                      <td>{new Date(order.date).toLocaleDateString('it-IT')}</td>
                      <td>{getStatusBadge(order.status)}</td>
                      <td>
                        <div className="progress-container">
                          <div className="progress-track">
                            <div
                              className="progress-bar"
                              style={{
                                width: `${Math.min(progress.percent, 100)}%`,
                                backgroundColor: getProgressBarColor(progress.percent, order.status),
                              }}
                            ></div>
                          </div>
                          <span className="progress-text">{progress.percent}%</span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => onViewOrder(order.id)}
                            title="Dettagli ordine"
                          >
                            Dettagli
                          </button>
                          {order.status !== 'COMPLETED' && order.status !== 'COMPLETED_DISCREPANCY' && (
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => onReceiveOrder(order.id)}
                              title="Registra arrivo merce"
                            >
                              Ricevi
                            </button>
                          )}
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => {
                              if (confirm(`Sei sicuro di voler eliminare l'ordine ${order.code}?`)) {
                                onDeleteOrder(order.id);
                              }
                            }}
                            title="Elimina ordine"
                          >
                            Elimina
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

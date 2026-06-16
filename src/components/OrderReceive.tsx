import React, { useState } from 'react';
import type { Order, ReceptionEntry } from '../types';

interface OrderReceiveProps {
  order: Order;
  onSaveReception: (
    orderId: string,
    entries: ReceptionEntry[],
    notes: string,
    shouldClose: boolean
  ) => void;
  onCancel: () => void;
}

export const OrderReceive: React.FC<OrderReceiveProps> = ({ order, onSaveReception, onCancel }) => {
  // Local state to track incoming quantities for each item
  // Initialize with the remaining quantity (ordered - received) or 0 if negative
  const [incomingQuantities, setIncomingQuantities] = useState<{ [itemId: string]: string }>(() => {
    const initial: { [itemId: string]: string } = {};
    order.items.forEach((item) => {
      const remaining = item.orderedQuantity - item.receivedQuantity;
      initial[item.id] = remaining > 0 ? String(remaining) : '0';
    });
    return initial;
  });

  const [notes, setNotes] = useState('');

  // Handle single item quantity change
  const handleQtyChange = (itemId: string, value: string) => {
    // Basic filter to allow empty string or valid decimal/integer numbers
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setIncomingQuantities((prev) => ({
        ...prev,
        [itemId]: value,
      }));
    }
  };

  // Helper to copy ordered qty to incoming qty for a single line
  const handleFillLine = (itemId: string, ordered: number, received: number) => {
    const remaining = ordered - received;
    setIncomingQuantities((prev) => ({
      ...prev,
      [itemId]: String(remaining > 0 ? remaining : 0),
    }));
  };

  // Helper to reset a single line to 0
  const handleResetLine = (itemId: string) => {
    setIncomingQuantities((prev) => ({
      ...prev,
      [itemId]: '0',
    }));
  };

  // Helper to autofill all items with their remaining ordered quantities
  const handleAutofillAll = () => {
    const updated: { [itemId: string]: string } = {};
    order.items.forEach((item) => {
      const remaining = item.orderedQuantity - item.receivedQuantity;
      updated[item.id] = remaining > 0 ? String(remaining) : '0';
    });
    setIncomingQuantities(updated);
  };

  // Helper to reset all inputs to 0
  const handleResetAll = () => {
    const updated: { [itemId: string]: string } = {};
    order.items.forEach((item) => {
      updated[item.id] = '0';
    });
    setIncomingQuantities(updated);
  };

  // Validate and submit the reception
  const handleSubmit = (shouldClose: boolean) => {
    const entries: ReceptionEntry[] = [];
    let hasIncomingQty = false;

    for (const item of order.items) {
      const inputStr = incomingQuantities[item.id];
      const qty = inputStr === '' ? 0 : parseFloat(inputStr);

      if (isNaN(qty) || qty < 0) {
        alert(`Quantità non valida per l'articolo "${item.name}".`);
        return;
      }

      if (qty > 0) {
        hasIncomingQty = true;
      }

      entries.push({
        itemId: item.id,
        quantity: qty,
      });
    }

    if (!hasIncomingQty && !shouldClose) {
      alert('Inserisci la quantità ricevuta per almeno un articolo prima di salvare una consegna parziale.');
      return;
    }

    // Double check with user if closing with empty incoming quantities
    if (!hasIncomingQty && shouldClose) {
      const confirmClose = confirm(
        'Non hai inserito alcuna merce in arrivo. Sei sicuro di voler chiudere l\'ordine così com\'è?'
      );
      if (!confirmClose) return;
    }

    // Call callback to handle state updates
    onSaveReception(order.id, entries, notes.trim(), shouldClose);
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="view-header" style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
        <div>
          <button className="btn btn-secondary btn-sm" onClick={onCancel} style={{ marginBottom: '0.75rem' }}>
            <svg className="icon-svg" viewBox="0 0 24 24" style={{ width: '14px', height: '14px', marginRight: '4px' }}>
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
            Annulla
          </button>
          <h2>Registra Arrivo Merce: Ordine {order.code}</h2>
          <span className="view-subtitle">Fornitore: <strong>{order.supplier}</strong> | Inserisci i colli effettivamente arrivati</span>
        </div>
        
        {/* Quick Helper Actions */}
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={handleAutofillAll}>
            Completa Tutto Rimanente
          </button>
          <button className="btn btn-secondary btn-sm" onClick={handleResetAll}>
            Azzera Input
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
        
        {/* Comparison Editor Table */}
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Confronto Articoli Ricevuti vs Ordinati</h3>
          
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th style={{ width: '25%' }}>Articolo</th>
                  <th style={{ width: '12%', textAlign: 'center' }}>Ordinato</th>
                  <th style={{ width: '12%', textAlign: 'center' }}>Ricevuto Prec.</th>
                  <th style={{ width: '20%', textAlign: 'center' }}>Arrivato Ora</th>
                  <th style={{ width: '16%', textAlign: 'center' }}>Nuovo Totale</th>
                  <th style={{ width: '15%' }}>Simulazione Discrepanza</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => {
                  const incoming = incomingQuantities[item.id] === '' ? 0 : parseFloat(incomingQuantities[item.id]);
                  const projectedTotal = item.receivedQuantity + incoming;
                  const diff = projectedTotal - item.orderedQuantity;

                  // Determine color-coded status based on simulated total
                  let diffLabel = 'Conforme';
                  let diffClass = 'discrepancy-ok';
                  if (projectedTotal === 0) {
                    diffLabel = `Mancante (-${item.orderedQuantity})`;
                    diffClass = 'discrepancy-none';
                  } else if (diff < 0) {
                    diffLabel = `Incompleto (${diff} ${item.unit})`;
                    diffClass = 'discrepancy-missing';
                  } else if (diff > 0) {
                    diffLabel = `Eccesso (+${diff} ${item.unit})`;
                    diffClass = 'discrepancy-excess';
                  }

                  return (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 500 }}>{item.name}</td>
                      <td style={{ textAlign: 'center' }}>{item.orderedQuantity} {item.unit}</td>
                      <td style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                        {item.receivedQuantity} {item.unit}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <input
                            type="text"
                            value={incomingQuantities[item.id]}
                            onChange={(e) => handleQtyChange(item.id, e.target.value)}
                            style={{ 
                              textAlign: 'center', 
                              fontWeight: 600, 
                              color: 'var(--primary-hover)',
                              padding: '0.4rem 0.5rem'
                            }}
                          />
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleFillLine(item.id, item.orderedQuantity, item.receivedQuantity)}
                            title="Imposta al rimanente ordinato"
                            style={{ padding: '0.4rem 0.6rem' }}
                          >
                            ✓
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleResetLine(item.id)}
                            title="Azzera riga"
                            style={{ padding: '0.4rem 0.6rem' }}
                          >
                            ✗
                          </button>
                        </div>
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 600 }}>
                        {projectedTotal} {item.unit}
                      </td>
                      <td>
                        <span className={`discrepancy-status ${diffClass}`} style={{ display: 'block', textAlign: 'center' }}>
                          {diffLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Notes and Submission Card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Salvataggio Ricezione</h3>
            
            <div className="form-group">
              <label htmlFor="reception-notes">Note Consegna</label>
              <textarea
                id="reception-notes"
                placeholder="es. Documento di trasporto n. XYZ, colli intatti..."
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                style={{ resize: 'vertical' }}
              ></textarea>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button 
                type="button" 
                className="btn btn-primary" 
                onClick={() => handleSubmit(false)}
                style={{ width: '100%' }}
              >
                Salva Consegna Parziale
              </button>
              
              <button 
                type="button" 
                className="btn btn-success" 
                onClick={() => handleSubmit(true)}
                style={{ width: '100%' }}
              >
                Chiudi e Completa Ordine
              </button>
              
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={onCancel}
                style={{ width: '100%' }}
              >
                Annulla
              </button>
            </div>
          </div>

          <div className="card" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            <h4 style={{ marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Guida alla Ricezione</h4>
            <ul style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <li><strong>Consegna Parziale:</strong> Registra i colli arrivati oggi. L'ordine rimarrà aperto per inserire nuovi arrivi in futuro.</li>
              <li><strong>Chiudi e Completa:</strong> Conclude l'ordine. Verranno calcolate le discrepanze finali ed il sistema non permetterà più ulteriori ricezioni per questo ordine.</li>
            </ul>
          </div>

        </div>

      </div>
    </div>
  );
};

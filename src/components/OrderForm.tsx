import React, { useState } from 'react';
import type { Order, OrderItem, Supplier } from '../types';

// Sentinel value used to trigger the "add new supplier" inline form
const NEW_SUPPLIER_VALUE = '__NEW__';

interface NewSupplierDraft {
  name: string;
  email: string;
  phone: string;
}

interface OrderFormProps {
  suppliers: Supplier[];
  onSave: (
    orderData: Omit<Order, 'id' | 'receptions' | 'status' | 'createdAt' | 'closedAt'>,
    newSupplier: NewSupplierDraft | null
  ) => void;
  onCancel: () => void;
  initialOrder?: Order;
}

interface TempItem {
  id: string;
  name: string;
  orderedQuantity: string;
  unit: string;
  price: string;
}

export const OrderForm: React.FC<OrderFormProps> = ({ suppliers, onSave, onCancel, initialOrder }) => {
  const [code, setCode] = useState(initialOrder?.code || '');

  // selectedSupplierId: ID of selected supplier, or NEW_SUPPLIER_VALUE, or '' (none)
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(() => {
    if (!initialOrder?.supplier) return '';
    const match = suppliers.find(s => s.name === initialOrder.supplier);
    return match ? match.id : '';
  });

  // Inline new-supplier form state
  const [newSupplier, setNewSupplier] = useState<NewSupplierDraft>({ name: '', email: '', phone: '' });
  const [showNewSupplierForm, setShowNewSupplierForm] = useState(false);

  const [date, setDate] = useState(
    initialOrder?.date
      ? new Date(initialOrder.date).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState(initialOrder?.notes || '');
  const [items, setItems] = useState<TempItem[]>(
    initialOrder?.items.map(item => ({
      id: item.id,
      name: item.name,
      orderedQuantity: String(item.orderedQuantity),
      unit: item.unit,
      price: item.price ? String(item.price) : '',
    })) || [{ id: '1', name: '', orderedQuantity: '1', unit: 'pz', price: '' }]
  );

  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const generateOrderCode = () => {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const year = new Date().getFullYear();
    setCode(`ORD-${year}-${randomNum}`);
  };

  const handleSelectChange = (value: string) => {
    setSelectedSupplierId(value);
    if (value === NEW_SUPPLIER_VALUE) {
      setShowNewSupplierForm(true);
    } else {
      setShowNewSupplierForm(false);
      setNewSupplier({ name: '', email: '', phone: '' });
    }
  };

  const handleAddItem = () => {
    setItems([...items, { id: Date.now().toString(), name: '', orderedQuantity: '1', unit: 'pz', price: '' }]);
  };

  const handleRemoveItem = (id: string) => {
    if (items.length === 1) { alert("L'ordine deve contenere almeno un articolo."); return; }
    setItems(items.filter(item => item.id !== id));
  };

  const handleItemChange = (id: string, field: keyof TempItem, value: string) => {
    setItems(items.map(item => (item.id === id ? { ...item, [field]: value } : item)));
  };

  // Derive the supplier name to save with the order
  const resolveSupplierName = (): string => {
    if (selectedSupplierId === NEW_SUPPLIER_VALUE) return newSupplier.name.trim();
    const found = suppliers.find(s => s.id === selectedSupplierId);
    return found ? found.name : '';
  };

  const validate = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (!code.trim()) newErrors.code = 'Il codice ordine è obbligatorio.';
    if (!date) newErrors.date = 'La data è obbligatoria.';

    // Validate supplier selection
    if (!selectedSupplierId) {
      newErrors.supplier = 'Seleziona un fornitore.';
    } else if (selectedSupplierId === NEW_SUPPLIER_VALUE) {
      if (!newSupplier.name.trim()) newErrors.supplier = 'Il nome del nuovo fornitore è obbligatorio.';
      if (newSupplier.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newSupplier.email))
        newErrors.supplierEmail = 'Email non valida.';
    }

    const itemErrors: string[] = [];
    items.forEach((item, index) => {
      if (!item.name.trim()) itemErrors.push(`Articolo ${index + 1}: nome obbligatorio.`);
      const qty = parseFloat(item.orderedQuantity);
      if (isNaN(qty) || qty <= 0) itemErrors.push(`Articolo ${index + 1}: quantità deve essere > 0.`);
      if (!item.unit.trim()) itemErrors.push(`Articolo ${index + 1}: unità di misura obbligatoria.`);
    });
    if (itemErrors.length > 0) newErrors.items = itemErrors.join(' | ');

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const formattedItems: OrderItem[] = items.map(item => ({
      id: item.id,
      name: item.name.trim(),
      orderedQuantity: parseFloat(item.orderedQuantity),
      receivedQuantity: 0,
      unit: item.unit.trim(),
      price: item.price ? parseFloat(item.price) : undefined,
    }));

    const isNew = selectedSupplierId === NEW_SUPPLIER_VALUE;

    onSave(
      {
        code: code.trim(),
        supplier: resolveSupplierName(),
        date,
        notes: notes.trim(),
        items: formattedItems,
      },
      isNew ? newSupplier : null
    );
  };

  return (
    <div className="card animate-fade-in" style={{ maxWidth: '860px', margin: '0 auto' }}>
      <div className="view-header" style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
        <div>
          <h2>{initialOrder ? 'Modifica Ordine' : "Nuovo Ordine d'Acquisto"}</h2>
          <span className="view-subtitle">Compila i dettagli e aggiungi gli articoli che desideri ordinare</span>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Row 1: Code + Supplier */}
        <div className="grid-cols-1 grid-cols-2">
          <div className="form-group">
            <label htmlFor="order-code">Codice Ordine</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                id="order-code"
                type="text"
                placeholder="es. ORD-2026-102"
                value={code}
                onChange={e => setCode(e.target.value)}
                style={{ flexGrow: 1 }}
              />
              <button type="button" className="btn btn-secondary" onClick={generateOrderCode} title="Genera codice">
                Genera
              </button>
            </div>
            {errors.code && <span className="help-text" style={{ color: 'var(--danger)' }}>{errors.code}</span>}
          </div>

          {/* Supplier selector */}
          <div className="form-group">
            <label htmlFor="supplier-select">Fornitore</label>
            <select
              id="supplier-select"
              value={selectedSupplierId}
              onChange={e => handleSelectChange(e.target.value)}
            >
              <option value="">— Seleziona un fornitore —</option>
              {suppliers.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
              <option value={NEW_SUPPLIER_VALUE}>＋ Aggiungi nuovo fornitore…</option>
            </select>
            {errors.supplier && <span className="help-text" style={{ color: 'var(--danger)' }}>{errors.supplier}</span>}
          </div>
        </div>

        {/* Inline new-supplier form */}
        {showNewSupplierForm && (
          <div
            className="animate-fade-in"
            style={{
              padding: '1.25rem',
              marginTop: '-0.5rem',
              marginBottom: '1.25rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-focus)',
              background: 'var(--primary-glow)',
            }}
          >
            <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--primary-hover)', marginBottom: '0.75rem' }}>
              Nuovo fornitore — i dati verranno salvati nell'anagrafica al salvataggio dell'ordine
            </p>
            <div className="grid-cols-1 grid-cols-3">
              <div className="form-group" style={{ marginBottom: '0' }}>
                <label htmlFor="new-sup-name">Ragione Sociale *</label>
                <input
                  id="new-sup-name"
                  type="text"
                  placeholder="es. Forniture S.r.l."
                  value={newSupplier.name}
                  onChange={e => setNewSupplier(n => ({ ...n, name: e.target.value }))}
                />
              </div>
              <div className="form-group" style={{ marginBottom: '0' }}>
                <label htmlFor="new-sup-email">Email (opzionale)</label>
                <input
                  id="new-sup-email"
                  type="email"
                  placeholder="es. ordini@fornitore.it"
                  value={newSupplier.email}
                  onChange={e => setNewSupplier(n => ({ ...n, email: e.target.value }))}
                />
                {errors.supplierEmail && <span className="help-text" style={{ color: 'var(--danger)' }}>{errors.supplierEmail}</span>}
              </div>
              <div className="form-group" style={{ marginBottom: '0' }}>
                <label htmlFor="new-sup-phone">Telefono (opzionale)</label>
                <input
                  id="new-sup-phone"
                  type="tel"
                  placeholder="es. 02 1234567"
                  value={newSupplier.phone}
                  onChange={e => setNewSupplier(n => ({ ...n, phone: e.target.value }))}
                />
              </div>
            </div>
          </div>
        )}

        {/* Row 2: Date + Notes */}
        <div className="grid-cols-1 grid-cols-2">
          <div className="form-group">
            <label htmlFor="date">Data Ordine</label>
            <input id="date" type="date" value={date} onChange={e => setDate(e.target.value)} />
            {errors.date && <span className="help-text" style={{ color: 'var(--danger)' }}>{errors.date}</span>}
          </div>
          <div className="form-group">
            <label htmlFor="notes">Note (Opzionale)</label>
            <input
              id="notes"
              type="text"
              placeholder="es. Consegna urgente, note di trasporto"
              value={notes}
              onChange={e => setNotes(e.target.value)}
            />
          </div>
        </div>

        {/* Items Management */}
        <div style={{ marginTop: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3>Articoli Ordinati</h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddItem}>
              <svg className="icon-svg" viewBox="0 0 24 24" style={{ marginRight: '4px', width: '16px', height: '16px' }}>
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Aggiungi Articolo
            </button>
          </div>

          {errors.items && (
            <div style={{ marginTop: '1rem', padding: '0.75rem', backgroundColor: 'var(--danger-bg)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--danger-border)' }}>
              <span className="help-text" style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>
                <strong>Attenzione:</strong> {errors.items}
              </span>
            </div>
          )}

          <div className="table-container" style={{ marginTop: '1rem' }}>
            <table className="items-table">
              <thead>
                <tr>
                  <th style={{ width: '45%' }}>Articolo *</th>
                  <th style={{ width: '15%' }}>Quantità *</th>
                  <th style={{ width: '15%' }}>U.M. *</th>
                  <th style={{ width: '15%' }}>Prezzo Unit. (€)</th>
                  <th style={{ width: '10%', textAlign: 'center' }}></th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id}>
                    <td>
                      <input
                        type="text"
                        placeholder="Nome o codice articolo"
                        value={item.name}
                        onChange={e => handleItemChange(item.id, 'name', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0.01"
                        step="any"
                        placeholder="0"
                        value={item.orderedQuantity}
                        onChange={e => handleItemChange(item.id, 'orderedQuantity', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        list="unit-suggestions"
                        type="text"
                        placeholder="es. pz"
                        value={item.unit}
                        onChange={e => handleItemChange(item.id, 'unit', e.target.value)}
                      />
                      <datalist id="unit-suggestions">
                        <option value="pz" />
                        <option value="kg" />
                        <option value="l" />
                        <option value="scatola" />
                        <option value="pacco" />
                        <option value="m" />
                      </datalist>
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={item.price}
                        onChange={e => handleItemChange(item.id, 'price', e.target.value)}
                      />
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        className="btn btn-danger btn-icon-only"
                        onClick={() => handleRemoveItem(item.id)}
                        title="Rimuovi riga"
                        style={{ padding: '0.4rem' }}
                      >
                        <svg className="icon-svg" viewBox="0 0 24 24" style={{ width: '16px', height: '16px' }}>
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Form Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>Annulla</button>
          <button type="submit" className="btn btn-primary">Salva Ordine</button>
        </div>
      </form>
    </div>
  );
};

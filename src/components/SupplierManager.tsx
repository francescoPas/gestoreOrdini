import React, { useState } from 'react';
import type { Supplier } from '../types';

interface SupplierManagerProps {
  suppliers: Supplier[];
  orderCountBySupplier: Record<string, number>;
  onAddSupplier: (data: Omit<Supplier, 'id' | 'createdAt'>) => void;
  onUpdateSupplier: (id: string, data: Omit<Supplier, 'id' | 'createdAt'>) => void;
  onDeleteSupplier: (id: string) => void;
}

interface SupplierFormState {
  name: string;
  email: string;
  phone: string;
}

const EMPTY_FORM: SupplierFormState = { name: '', email: '', phone: '' };

export const SupplierManager: React.FC<SupplierManagerProps> = ({
  suppliers,
  orderCountBySupplier,
  onAddSupplier,
  onUpdateSupplier,
  onDeleteSupplier,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SupplierFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<SupplierFormState>>({});
  const [search, setSearch] = useState('');

  const filtered = suppliers.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.email ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const validate = (): boolean => {
    const newErrors: Partial<SupplierFormState> = {};
    if (!form.name.trim()) newErrors.name = 'Il nome è obbligatorio.';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      newErrors.email = 'Email non valida.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      name: form.name.trim(),
      email: form.email.trim() || undefined,
      phone: form.phone.trim() || undefined,
    };

    if (editingId) {
      onUpdateSupplier(editingId, payload);
    } else {
      onAddSupplier(payload);
    }
    handleCancel();
  };

  const handleEditClick = (supplier: Supplier) => {
    setEditingId(supplier.id);
    setForm({ name: supplier.name, email: supplier.email ?? '', phone: supplier.phone ?? '' });
    setErrors({});
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErrors({});
  };

  const handleDeleteClick = (supplier: Supplier) => {
    const count = orderCountBySupplier[supplier.id] ?? 0;
    const msg = count > 0
      ? `Attenzione: il fornitore "${supplier.name}" è associato a ${count} ordine/i. Eliminandolo, il nome rimarrà sugli ordini esistenti ma non sarà più disponibile nella lista. Continuare?`
      : `Sei sicuro di voler eliminare il fornitore "${supplier.name}"?`;
    if (confirm(msg)) onDeleteSupplier(supplier.id);
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="view-header" style={{ marginBottom: '1.5rem' }}>
        <div className="view-title-desc">
          <h2>Anagrafica Fornitori</h2>
          <span className="view-subtitle">Gestisci i tuoi fornitori e consultali durante la creazione degli ordini</span>
        </div>
        {!showForm && (
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>
            <svg className="icon-svg" viewBox="0 0 24 24" style={{ marginRight: '4px' }}>
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            Nuovo Fornitore
          </button>
        )}
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <div className="card animate-fade-in" style={{ marginBottom: '2rem', borderColor: 'var(--border-focus)' }}>
          <h3 style={{ marginBottom: '1.25rem' }}>
            {editingId ? 'Modifica Fornitore' : 'Aggiungi Nuovo Fornitore'}
          </h3>
          <form onSubmit={handleSubmit}>
            <div className="grid-cols-1 grid-cols-3">
              <div className="form-group">
                <label htmlFor="sup-name">Ragione Sociale / Nome *</label>
                <input
                  id="sup-name"
                  type="text"
                  placeholder="es. Ortofrutta Fresca S.r.l."
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
                {errors.name && <span className="help-text" style={{ color: 'var(--danger)' }}>{errors.name}</span>}
              </div>
              <div className="form-group">
                <label htmlFor="sup-email">Email (Opzionale)</label>
                <input
                  id="sup-email"
                  type="email"
                  placeholder="es. ordini@fornitore.it"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                />
                {errors.email && <span className="help-text" style={{ color: 'var(--danger)' }}>{errors.email}</span>}
              </div>
              <div className="form-group">
                <label htmlFor="sup-phone">Telefono (Opzionale)</label>
                <input
                  id="sup-phone"
                  type="tel"
                  placeholder="es. 02 1234567"
                  value={form.phone}
                  onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
              <button type="button" className="btn btn-secondary" onClick={handleCancel}>Annulla</button>
              <button type="submit" className="btn btn-primary">
                {editingId ? 'Salva Modifiche' : 'Aggiungi Fornitore'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search */}
      <div className="card">
        <div style={{ marginBottom: '1.25rem' }}>
          <div className="search-input-wrapper">
            <input
              type="text"
              placeholder="Cerca per nome o email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: '2.5rem' }}
            />
            <svg className="icon-svg" viewBox="0 0 24 24" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            <svg className="icon-svg" viewBox="0 0 24 24" style={{ width: '48px', height: '48px', marginBottom: '1rem', opacity: 0.4 }}>
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
            <p>Nessun fornitore trovato.</p>
            {!showForm && (
              <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowForm(true)}>
                Aggiungi il primo fornitore
              </button>
            )}
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Ragione Sociale</th>
                  <th>Email</th>
                  <th>Telefono</th>
                  <th style={{ textAlign: 'center' }}>Ordini Associati</th>
                  <th>Inserito il</th>
                  <th style={{ textAlign: 'right' }}>Azioni</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(supplier => {
                  const count = orderCountBySupplier[supplier.id] ?? 0;
                  return (
                    <tr key={supplier.id}>
                      <td style={{ fontWeight: 600 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          <div style={{
                            width: '34px', height: '34px', borderRadius: '8px',
                            background: 'linear-gradient(135deg, var(--primary), var(--info))',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '0.85rem', fontWeight: 700, flexShrink: 0
                          }}>
                            {supplier.name.charAt(0).toUpperCase()}
                          </div>
                          {supplier.name}
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {supplier.email
                          ? <a href={`mailto:${supplier.email}`} style={{ color: 'var(--primary-hover)' }}>{supplier.email}</a>
                          : <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>–</span>}
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {supplier.phone ?? <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>–</span>}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`badge ${count > 0 ? 'badge-sent' : 'badge-draft'}`}>{count}</span>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        {new Date(supplier.createdAt).toLocaleDateString('it-IT')}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => handleEditClick(supplier)}>
                            Modifica
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDeleteClick(supplier)}>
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

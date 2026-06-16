import { useState, useEffect } from 'react';
import type { Order, ReceptionLog, ReceptionEntry, OrderStatus, Supplier } from './types';
import { Stats } from './components/Stats';
import { Dashboard } from './components/Dashboard';
import { OrderForm } from './components/OrderForm';
import { OrderDetails } from './components/OrderDetails';
import { OrderReceive } from './components/OrderReceive';
import { SupplierManager } from './components/SupplierManager';
import { testSupabaseConnection } from './lib/supabaseTest';

type View = 'DASHBOARD' | 'NEW_ORDER' | 'VIEW_DETAILS' | 'RECEIVE_ORDER' | 'SUPPLIERS';

interface NewSupplierDraft { name: string; email: string; phone: string; }

function App() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [activeView, setActiveView] = useState<View>('DASHBOARD');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  console.log('App rendering - loading:', isLoading);

  // ── Boot: load from Supabase ──────────────────────────────────────────────
  useEffect(() => {
    const loadData = async () => {
      try {
        console.log('useEffect: Starting to load data...');
        setIsLoading(true);
        setError(null);
        
        // Test connection first
        console.log('Testing Supabase connection...');
        const testResult = await testSupabaseConnection();
        
        if (!testResult.success) {
          throw new Error(`Connection failed: ${testResult.message}`);
        }
        
        console.log('Connection OK, now importing service...');
        // Only import service after test passes
        const supabaseService = await import('./lib/supabaseService-simple');
        
        console.log('Loading orders and suppliers...');
        const [loadedOrders, loadedSuppliers] = await Promise.all([
          supabaseService.getOrders(),
          supabaseService.getSuppliers(),
        ]);

        console.log('Loaded:', loadedOrders.length, 'orders,', loadedSuppliers.length, 'suppliers');
        setOrders(loadedOrders);
        setSuppliers(loadedSuppliers);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        console.error('Error:', message);
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  // ── Supplier CRUD ──────────────────────────────────────────────────────────
  const handleAddSupplier = async (data: Omit<Supplier, 'id' | 'createdAt'>) => {
    try {
      const supabaseService = await import('./lib/supabaseService-simple');
      const newSupplier = await supabaseService.createSupplier(data);
      setSuppliers([...suppliers, newSupplier]);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error adding supplier';
      setError(message);
      console.error('Failed to add supplier:', err);
    }
  };

  const handleUpdateSupplier = async (id: string, data: Omit<Supplier, 'id' | 'createdAt'>) => {
    try {
      const supabaseService = await import('./lib/supabaseService-simple');
      const updated = await supabaseService.updateSupplier(id, data);
      setSuppliers(suppliers.map(s => (s.id === id ? updated : s)));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error updating supplier';
      setError(message);
      console.error('Failed to update supplier:', err);
    }
  };

  const handleDeleteSupplier = async (id: string) => {
    try {
      const supabaseService = await import('./lib/supabaseService-simple');
      await supabaseService.deleteSupplier(id);
      setSuppliers(suppliers.filter(s => s.id !== id));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error deleting supplier';
      setError(message);
      console.error('Failed to delete supplier:', err);
    }
  };

  // ── Order handlers ─────────────────────────────────────────────────────────
  const handleSaveNewOrder = async (
    orderData: Omit<Order, 'id' | 'receptions' | 'status' | 'createdAt' | 'closedAt'>,
    newSupplierDraft: NewSupplierDraft | null
  ) => {
    try {
      const supabaseService = await import('./lib/supabaseService-simple');
      let updatedSuppliers = suppliers;

      if (newSupplierDraft && newSupplierDraft.name.trim()) {
        const newSup = await supabaseService.createSupplier({
          name: newSupplierDraft.name.trim(),
          email: newSupplierDraft.email.trim() || undefined,
          phone: newSupplierDraft.phone.trim() || undefined,
        });
        updatedSuppliers = [...suppliers, newSup];
        setSuppliers(updatedSuppliers);
      }

      const newOrder: any = {
        ...orderData,
        items: orderData.items || [],
        status: 'PENDING',
      };

      const created = await supabaseService.createOrder(newOrder);
      setOrders([created, ...orders]);
      setActiveView('DASHBOARD');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error creating order';
      setError(message);
      console.error('Failed to save order:', err);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      const supabaseService = await import('./lib/supabaseService-simple');
      await supabaseService.deleteOrder(orderId);
      setOrders(orders.filter(o => o.id !== orderId));
      if (selectedOrderId === orderId) { setSelectedOrderId(null); setActiveView('DASHBOARD'); }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error deleting order';
      setError(message);
      console.error('Failed to delete order:', err);
    }
  };

  const handleSaveReception = async (
    orderId: string,
    entries: ReceptionEntry[],
    receptionNotes: string,
    shouldClose: boolean
  ) => {
    try {
      const supabaseService = await import('./lib/supabaseService-simple');
      const order = orders.find(o => o.id === orderId);
      if (!order) throw new Error('Order not found');

      const newLog: ReceptionLog = {
        id: `rec-${Date.now()}`,
        date: new Date().toISOString(),
        notes: receptionNotes || undefined,
        items: entries.filter(e => e.quantity > 0),
      };

      await supabaseService.addReception(orderId, newLog);

      const updatedItems = order.items.map(item => {
        const entry = entries.find(e => e.itemId === item.id);
        return { ...item, receivedQuantity: item.receivedQuantity + (entry ? entry.quantity : 0) };
      });

      let newStatus: OrderStatus = 'PARTIAL';
      if (shouldClose) {
        const hasDiscrepancy = updatedItems.some(i => i.receivedQuantity !== i.orderedQuantity);
        newStatus = hasDiscrepancy ? 'COMPLETED_DISCREPANCY' : 'COMPLETED';
      } else {
        const totalReceived = updatedItems.reduce((s, i) => s + i.receivedQuantity, 0);
        newStatus = totalReceived > 0 ? 'PARTIAL' : 'PENDING';
      }

      await supabaseService.updateOrderStatus(orderId, newStatus);

      const updated = orders.map(o =>
        o.id === orderId
          ? { ...o, items: updatedItems, receptions: [...o.receptions, newLog], status: newStatus }
          : o
      );

      setOrders(updated);
      setSelectedOrderId(orderId);
      setActiveView('VIEW_DETAILS');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error saving reception';
      setError(message);
      console.error('Failed to save reception:', err);
    }
  };

  const handleReopenOrder = async (orderId: string) => {
    try {
      const supabaseService = await import('./lib/supabaseService-simple');
      const order = orders.find(o => o.id === orderId);
      if (!order) throw new Error('Order not found');

      const totalReceived = order.items.reduce((s, i) => s + i.receivedQuantity, 0);
      const newStatus: OrderStatus = totalReceived > 0 ? 'PARTIAL' : 'PENDING';

      await supabaseService.updateOrderStatus(orderId, newStatus);
      setOrders(orders.map(o =>
        o.id === orderId ? { ...o, status: newStatus } : o
      ));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error reopening order';
      setError(message);
      console.error('Failed to reopen order:', err);
    }
  };

  const handleImportOrders = async (imported: Order[]) => {
    try {
      const supabaseService = await import('./lib/supabaseService-simple');
      for (const order of imported) {
        await supabaseService.createOrder(order);
      }
      
      const updated = await supabaseService.getOrders();
      setOrders(updated);
      setActiveView('DASHBOARD');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error importing orders';
      setError(message);
      console.error('Failed to import orders:', err);
    }
  };

  // ── View router ────────────────────────────────────────────────────────────
  const renderActiveView = () => {
    if (isLoading) {
      return (
        <div style={{ padding: '2rem', textAlign: 'center' }}>
          <h2>⏳ Caricamento da Supabase...</h2>
          <p style={{color: '#666'}}>Verifica la console del browser (F12) per i dettagli</p>
        </div>
      );
    }

    if (error) {
      return (
        <div style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto' }}>
          <h2 style={{color: '#d32f2f'}}>❌ Errore Supabase</h2>
          <p style={{background: '#ffe0e0', padding: '1rem', borderRadius: '4px', borderLeft: '4px solid #d32f2f'}}>
            {error}
          </p>
          <h4>Soluzione:</h4>
          <ol>
            <li><strong>Esegui lo schema SQL:</strong>
              <ul>
                <li>Accedi a <a href="https://supabase.com" target="_blank" rel="noopener noreferrer">supabase.com</a></li>
                <li>Vai a SQL Editor del tuo progetto</li>
                <li>Copia il contenuto di <code>schema.sql</code> da questo progetto</li>
                <li>Esegui la query</li>
              </ul>
            </li>
            <li><strong>Configura le RLS policies</strong></li>
            <li>Verifica che <code>.env.local</code> abbia le credenziali corrette</li>
          </ol>
          <button onClick={() => window.location.reload()} style={{
            marginTop: '1rem',
            padding: '0.7rem 1.5rem',
            background: '#1976d2',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '16px'
          }}>
            🔄 Riprova
          </button>
        </div>
      );
    }

    const selectedOrder = orders.find(o => o.id === selectedOrderId);

    switch (activeView) {
      case 'DASHBOARD':
        return (
          <>
            <Stats orders={orders} />
            <Dashboard
              orders={orders}
              onViewOrder={id => { setSelectedOrderId(id); setActiveView('VIEW_DETAILS'); }}
              onReceiveOrder={id => { setSelectedOrderId(id); setActiveView('RECEIVE_ORDER'); }}
              onDeleteOrder={handleDeleteOrder}
              onAddOrderClick={() => setActiveView('NEW_ORDER')}
              onImportOrders={handleImportOrders}
            />
          </>
        );

      case 'SUPPLIERS':
        return (
          <SupplierManager
            suppliers={suppliers}
            orderCountBySupplier={Object.fromEntries(
              suppliers.map(s => [s.id, orders.filter(o => o.supplier === s.name).length])
            )}
            onAddSupplier={handleAddSupplier}
            onUpdateSupplier={handleUpdateSupplier}
            onDeleteSupplier={handleDeleteSupplier}
          />
        );

      case 'NEW_ORDER':
        return (
          <OrderForm
            suppliers={suppliers}
            onSave={handleSaveNewOrder}
            onCancel={() => setActiveView('DASHBOARD')}
          />
        );

      case 'VIEW_DETAILS':
        if (!selectedOrder) { setActiveView('DASHBOARD'); return null; }
        return (
          <OrderDetails
            order={selectedOrder}
            onBack={() => setActiveView('DASHBOARD')}
            onReceiveClick={() => setActiveView('RECEIVE_ORDER')}
            onReopenOrder={handleReopenOrder}
          />
        );

      case 'RECEIVE_ORDER':
        if (!selectedOrder) { setActiveView('DASHBOARD'); return null; }
        return (
          <OrderReceive
            order={selectedOrder}
            onSaveReception={handleSaveReception}
            onCancel={() => setActiveView('VIEW_DETAILS')}
          />
        );

      default:
        return null;
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="app-container">
      <header className="navbar">
        <div className="brand" style={{ cursor: 'pointer' }} onClick={() => setActiveView('DASHBOARD')}>
          <div className="brand-icon">GO</div>
          <div>
            <h1>Gestore Ordini</h1>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Pannello di Controllo Merci</span>
          </div>
        </div>

        <nav className="nav-links">
          <button
            className={`nav-btn ${['DASHBOARD', 'VIEW_DETAILS', 'RECEIVE_ORDER'].includes(activeView) ? 'active' : ''}`}
            onClick={() => setActiveView('DASHBOARD')}
          >
            Dashboard
          </button>
          <button
            className={`nav-btn ${activeView === 'NEW_ORDER' ? 'active' : ''}`}
            onClick={() => setActiveView('NEW_ORDER')}
          >
            Nuovo Ordine
          </button>
          <button
            className={`nav-btn ${activeView === 'SUPPLIERS' ? 'active' : ''}`}
            onClick={() => setActiveView('SUPPLIERS')}
          >
            Fornitori
            {suppliers.length > 0 && (
              <span style={{
                marginLeft: '0.4rem', fontSize: '0.7rem', fontWeight: 700,
                background: 'rgba(255,255,255,0.15)', borderRadius: '30px',
                padding: '1px 7px',
              }}>
                {suppliers.length}
              </span>
            )}
          </button>
        </nav>
      </header>

      <main>{renderActiveView()}</main>
    </div>
  );
}

export default App;

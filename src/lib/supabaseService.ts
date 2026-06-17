import { supabase } from './supabaseClient';
import type { Order, Supplier, OrderItem, ReceptionLog, ReceptionEntry, OrderStatus } from '../types';

// ============ SUPPLIERS ============

export async function getSuppliers(): Promise<Supplier[]> {
  const { data, error } = await supabase
    .from('suppliers')
    .select('*')
    .order('name', { ascending: true });

  if (error) throw error;

  return (data || []).map(row => ({
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    createdAt: row.created_at,
  }));
}

export async function createSupplier(supplier: Omit<Supplier, 'id' | 'createdAt'>): Promise<Supplier> {
  const { data, error } = await supabase
    .from('suppliers')
    .insert([
      {
        code: supplier.name.toLowerCase().replace(/\s+/g, '-').substring(0, 20),
        name: supplier.name,
        email: supplier.email || null,
        phone: supplier.phone || null,
      },
    ])
    .select()
    .single();

  if (error) throw error;

  return {
    id: data.id,
    name: data.name,
    email: data.email,
    phone: data.phone,
    createdAt: data.created_at,
  };
}

export async function updateSupplier(id: string, supplier: Partial<Supplier>): Promise<Supplier> {
  const { data, error } = await supabase
    .from('suppliers')
    .update({
      name: supplier.name,
      email: supplier.email || null,
      phone: supplier.phone || null,
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;

  return {
    id: data.id,
    name: data.name,
    email: data.email,
    phone: data.phone,
    createdAt: data.created_at,
  };
}

export async function deleteSupplier(id: string): Promise<void> {
  const { error } = await supabase
    .from('suppliers')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// ============ ORDERS ============

export async function getOrders(): Promise<Order[]> {
  const { data: orders, error: ordersError } = await supabase
    .from('orders')
    .select(`
      id,
      code,
      supplier_id,
      order_date,
      status,
      created_at,
      updated_at
    `)
    .order('order_date', { ascending: false });

  if (ordersError) throw ordersError;

  if (!orders) return [];

  // Fetch related data for each order
  const enrichedOrders = await Promise.all(
    orders.map(async (order) => {
      const [supplier, items, receptions] = await Promise.all([
        getSupplierById(order.supplier_id),
        getOrderItems(order.id),
        getOrderReceptions(order.id),
      ]);

      return {
        id: order.id,
        code: order.code,
        supplier: supplier?.name || 'Unknown',
        date: order.order_date,
        notes: '',
        items,
        receptions,
        status: order.status as OrderStatus,
        createdAt: order.created_at,
      };
    })
  );

  return enrichedOrders;
}

export async function getOrderById(id: string): Promise<Order | null> {
  const { data: order, error } = await supabase
    .from('orders')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  if (!order) return null;

  const [supplier, items, receptions] = await Promise.all([
    getSupplierById(order.supplier_id),
    getOrderItems(order.id),
    getOrderReceptions(order.id),
  ]);

  return {
    id: order.id,
    code: order.code,
    supplier: supplier?.name || 'Unknown',
    date: order.order_date,
    notes: '',
    items,
    receptions,
    status: order.status as OrderStatus,
    createdAt: order.created_at,
  };
}

export async function createOrder(order: Omit<Order, 'id' | 'createdAt' | 'receptions'>): Promise<Order> {
  // Get supplier ID from supplier name
  const suppliers = await getSuppliers();
  const supplier = suppliers.find(s => s.name === order.supplier);
  if (!supplier) throw new Error(`Supplier "${order.supplier}" not found`);

  // Create order
  const { data: newOrder, error: orderError } = await supabase
    .from('orders')
    .insert([
      {
        code: order.code,
        supplier_id: supplier.id,
        order_date: order.date,
        status: order.status,
      },
    ])
    .select()
    .single();

  if (orderError) throw orderError;

  // Create order items
  if (order.items && order.items.length > 0) {
    const itemsToInsert = order.items.map(item => ({
      order_id: newOrder.id,
      description: item.name,
      ordered_quantity: item.orderedQuantity,
      received_quantity: item.receivedQuantity,
      unit_of_measure: item.unit,
      unit_price: item.price || 0,
    }));

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(itemsToInsert);

    if (itemsError) throw itemsError;
  }

  return {
    id: newOrder.id,
    code: newOrder.code,
    supplier: order.supplier,
    date: newOrder.order_date,
    notes: '',
    items: order.items || [],
    receptions: [],
    status: newOrder.status as OrderStatus,
    createdAt: newOrder.created_at,
  };
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<void> {
  const { error } = await supabase
    .from('orders')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw error;
}

export async function deleteOrder(id: string): Promise<void> {
  const { error } = await supabase
    .from('orders')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// ============ ORDER ITEMS ============

async function getOrderItems(orderId: string): Promise<OrderItem[]> {
  const { data, error } = await supabase
    .from('order_items')
    .select('*')
    .eq('order_id', orderId)
    .order('created_at', { ascending: true });

  if (error) throw error;

  return (data || []).map(row => ({
    id: row.id,
    name: row.description,
    orderedQuantity: row.ordered_quantity,
    receivedQuantity: row.received_quantity,
    unit: row.unit_of_measure,
    price: row.unit_price,
  }));
}

export async function addOrderItem(orderId: string, item: OrderItem): Promise<OrderItem> {
  const { data, error } = await supabase
    .from('order_items')
    .insert([
      {
        order_id: orderId,
        description: item.name,
        ordered_quantity: item.orderedQuantity,
        received_quantity: item.receivedQuantity,
        unit_of_measure: item.unit,
        unit_price: item.price || 0,
      },
    ])
    .select()
    .single();

  if (error) throw error;

  return {
    id: data.id,
    name: data.description,
    orderedQuantity: data.ordered_quantity,
    receivedQuantity: data.received_quantity,
    unit: data.unit_of_measure,
    price: data.unit_price,
  };
}

export async function deleteOrderItem(itemId: string): Promise<void> {
  const { error } = await supabase
    .from('order_items')
    .delete()
    .eq('id', itemId);

  if (error) throw error;
}

// ============ RECEPTIONS ============

async function getOrderReceptions(orderId: string): Promise<ReceptionLog[]> {
  const { data, error } = await supabase
    .from('reception_logs')
    .select('*')
    .eq('order_id', orderId)
    .order('reception_date', { ascending: false });

  if (error) throw error;

  // Group by reception_date to recreate ReceptionLog structure
  const logMap = new Map<string, ReceptionEntry[]>();

  (data || []).forEach(row => {
    if (!logMap.has(row.reception_date)) {
      logMap.set(row.reception_date, []);
    }
    logMap.get(row.reception_date)!.push({
      itemId: row.item_id,
      quantity: row.received_quantity,
    });
  });

  return Array.from(logMap.entries()).map(([date, items]) => ({
    id: `${orderId}-${date}`,
    date,
    items,
  }));
}

export async function addReception(orderId: string, reception: ReceptionLog): Promise<ReceptionLog> {
  const receptionEntries = reception.items.map(item => ({
    order_id: orderId,
    reception_date: reception.date,
    item_id: item.itemId,
    received_quantity: item.quantity,
    notes: reception.notes || null,
  }));

  const { error } = await supabase
    .from('reception_logs')
    .insert(receptionEntries);

  if (error) throw error;

  // Update order items' received quantities
  for (const item of reception.items) {
    const { data: orderItem } = await supabase
      .from('order_items')
      .select('received_quantity')
      .eq('id', item.itemId)
      .single();

    if (orderItem) {
      const newReceivedQty = (orderItem.received_quantity || 0) + item.quantity;
      await supabase
        .from('order_items')
        .update({ received_quantity: newReceivedQty })
        .eq('id', item.itemId);
    }
  }

  return reception;
}

// ============ HELPERS ============

async function getSupplierById(id: string): Promise<Supplier | null> {
  const { data, error } = await supabase
    .from('suppliers')
    .select('*')
    .eq('id', id)
    .single();

  if (error) return null;

  return {
    id: data.id,
    name: data.name,
    email: data.email,
    phone: data.phone,
    createdAt: data.created_at,
  };
}

import { supabase } from './supabaseClient';

// Temporary simplified service - using any types to avoid circular dependencies
// TODO: Add proper types once module resolution is fixed

// ── Code Generation ────────────────────────────────────────────────────────
async function generateSupplierCode(): Promise<string> {
  try {
    const { count, error } = await supabase
      .from('suppliers')
      .select('*', { count: 'exact', head: true });
    
    if (error) throw error;
    const nextNumber = (count || 0) + 1;
    return `SUP-${String(nextNumber).padStart(6, '0')}`;
  } catch (err) {
    // Fallback: use timestamp if count fails
    const random = Math.floor(Math.random() * 10000);
    return `SUP-${Date.now()}-${random}`;
  }
}

async function generateOrderCode(): Promise<string> {
  try {
    const { count, error } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true });
    
    if (error) throw error;
    const nextNumber = (count || 0) + 1;
    return `ORD-${String(nextNumber).padStart(6, '0')}`;
  } catch (err) {
    // Fallback: use timestamp if count fails
    const random = Math.floor(Math.random() * 10000);
    return `ORD-${Date.now()}-${random}`;
  }
}

export async function getSuppliers(): Promise<any[]> {
  console.log('getSuppliers called');
  try {
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .order('name', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('getSuppliers error:', err);
    throw err;
  }
}

export async function getOrders(): Promise<any[]> {
  console.log('getOrders called');
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('order_date', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('getOrders error:', err);
    throw err;
  }
}

export async function createSupplier(supplier: any): Promise<any> {
  console.log('createSupplier called');
  const code = await generateSupplierCode();
  
  const { data, error } = await supabase
    .from('suppliers')
    .insert([{ ...supplier, code }])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function createOrder(order: any): Promise<any> {
  console.log('createOrder called');
  const code = await generateOrderCode();
  
  const { data, error } = await supabase
    .from('orders')
    .insert([{ ...order, code }])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateSupplier(id: string, supplier: any): Promise<any> {
  console.log('updateSupplier called');
  const { data, error } = await supabase
    .from('suppliers')
    .update(supplier)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteSupplier(id: string): Promise<void> {
  console.log('deleteSupplier called');
  const { error } = await supabase
    .from('suppliers')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export async function deleteOrder(id: string): Promise<void> {
  console.log('deleteOrder called');
  const { error } = await supabase
    .from('orders')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export async function updateOrderStatus(id: string, status: string): Promise<void> {
  console.log('updateOrderStatus called');
  const { error } = await supabase
    .from('orders')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw error;
}

export async function addReception(orderId: string, reception: any): Promise<any> {
  console.log('addReception called');
  return { success: true };
}

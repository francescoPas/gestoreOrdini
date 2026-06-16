import { supabase } from './supabaseClient';

export async function testSupabaseConnection() {
  console.log('🔍 Testing Supabase connection...');
  
  try {
    // Test 1: Check if client is initialized
    if (!supabase) {
      throw new Error('Supabase client not initialized');
    }
    console.log('✅ Supabase client initialized');

    // Test 2: Simple health check - try to query suppliers table
    const { error: suppliersError } = await supabase
      .from('suppliers')
      .select('id')
      .limit(1);

    if (suppliersError) {
      console.error('❌ Query failed:', suppliersError.message);
      throw new Error(`Database query failed: ${suppliersError.message}`);
    }
    console.log('✅ Database is accessible');

    console.log('🎉 Connection test passed!');
    return { success: true, message: 'Connection OK' };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('💥 Connection test failed:', message);
    return { success: false, message };
  }
}

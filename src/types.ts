export type OrderStatus = 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'COMPLETED_DISCREPANCY';

export interface OrderItem {
  id: string;
  name: string;
  orderedQuantity: number;
  receivedQuantity: number; // Cumulative total received
  unit: string; // e.g., 'pz', 'kg', 'l', 'scatola'
  price?: number; // Optional price per unit
}

export interface ReceptionEntry {
  itemId: string;
  quantity: number; // Quantity received in this specific reception
}

export interface ReceptionLog {
  id: string;
  date: string;
  notes?: string;
  items: ReceptionEntry[];
}

export interface Order {
  id: string; // Unique internal ID
  code: string; // User-facing order code (e.g., ORD-001)
  supplier: string;
  date: string; // Order date
  notes: string;
  items: OrderItem[];
  receptions: ReceptionLog[];
  status: OrderStatus;
  createdAt: string;
  closedAt?: string;
}

export interface DashboardStats {
  totalOrders: number;
  pendingOrders: number;
  partialOrders: number;
  completedOrders: number;
  discrepancyOrders: number;
}

export interface Supplier {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  createdAt: string;
}


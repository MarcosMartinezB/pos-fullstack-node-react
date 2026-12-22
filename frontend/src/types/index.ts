export type Role = "ADMIN" | "CAJERO" | "COCINERO" | "MESERO";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive?: boolean;
  createdAt?: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: Role;
}

export interface Category {
  id: string;
  name: string;
  isActive: boolean;
}

export type ProductType = "ELABORACION_PROPIA" | "TERMINADO" | "TICKET_ACTIVIDAD";

export interface Product {
  id: string;
  name: string;
  barcode?: string | null;
  description: string | null;
  price: number;
  productType?: ProductType;
  requiresKitchen: boolean;
  isAvailable: boolean;
  categoryId: string;
  category?: { id: string; name: string };
}

export type TableStatus = "AVAILABLE" | "OCCUPIED" | "RESERVED";

export interface DiningTable {
  id: string;
  number: number;
  code?: string | null;
  capacity: number;
  status: TableStatus;
  isActive?: boolean;
}

export interface CashMovement {
  id: string;
  type: "INCOME" | "EXPENSE";
  amount: number;
  reason: string;
  createdAt: string;
}

export interface CashShift {
  id: string;
  openingAmount: number;
  closingAmount: number | null;
  status: "OPEN" | "CLOSED";
  openedAt: string;
  closedAt: string | null;
  openedBy?: { id: string; name: string; role: Role };
  movements?: CashMovement[];
}

export type OrderStatus =
  | "PENDING"
  | "IN_KITCHEN"
  | "READY"
  | "DELIVERED"
  | "PAID"
  | "CANCELLED";

export type PaymentMethod = "CASH" | "DEBIT" | "CREDIT" | "TRANSFER" | "INTERNAL_CONSUMPTION";

export interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  notes: string | null;
  product?: { id: string; name: string; barcode?: string | null; productType?: ProductType; requiresKitchen: boolean };
}

export interface Order {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  total: number;
  paymentMethod: PaymentMethod | null;
  notes: string | null;
  cancelReason?: string | null;
  tableId: string | null;
  createdAt: string;
  user?: { id: string; name: string; role: Role };
  consumedBy?: { id: string; name: string; role: Role } | null;
  table?: { id: string; number: number; code?: string | null; status: TableStatus } | null;
  items: OrderItem[];
}

export interface AuditLog {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  details: Record<string, unknown> | null;
  createdAt: string;
  user?: { id: string; name: string; email: string; role: Role } | null;
}

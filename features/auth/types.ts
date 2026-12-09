import type { Database } from "@/types/database";

export type UserRole = Database["public"]["Enums"]["user_role"];
export type OrderStatus = Database["public"]["Enums"]["order_status"];
export type PaymentStatus = Database["public"]["Enums"]["payment_status"];
export type PaymentMethod = Database["public"]["Enums"]["payment_method"];
export type FulfillmentType = Database["public"]["Enums"]["fulfillment_type"];
export type CurrencyCode = Database["public"]["Enums"]["currency_code"];

/** Narrow, client-safe user identity returned by the auth data access layer. */
export interface AuthUserSummary {
  id: string;
  email: string | null;
  emailConfirmed: boolean;
}

/** Application profile. `role` is always read from public.profiles, never user metadata. */
export interface AuthProfile {
  id: string;
  email: string | null;
  fullName: string | null;
  phone: string | null;
  avatarPath: string | null;
  role: UserRole;
  isActive: boolean;
  marketingOptIn: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthContext {
  user: AuthUserSummary | null;
  profile: AuthProfile | null;
}

export interface AddressRecord {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  region: string | null;
  postalCode: string | null;
  countryCode: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItemRecord {
  id: string;
  productName: string;
  productSlug: string;
  variantName: string;
  sku: string;
  quantity: number;
  unitPriceXof: number;
  lineTotalXof: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  fulfillmentType: FulfillmentType;
  currency: CurrencyCode;
  subtotalXof: number;
  discountXof: number;
  shippingXof: number;
  totalXof: number;
  totalDisplay: number | null;
  customerEmail: string | null;
  customerPhone: string | null;
  customerNote: string | null;
  shippingAddress: Record<string, unknown> | null;
  cancellationReason: string | null;
  placedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderDetailRecord extends OrderRecord {
  items: OrderItemRecord[];
  payments: PaymentRecord[];
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  amountXof: number;
  currency: CurrencyCode;
  method: PaymentMethod;
  status: PaymentStatus;
  reference: string | null;
  rejectionReason: string | null;
  createdAt: string;
}

export interface AdminOrderRecord extends OrderRecord {
  internalNote: string | null;
  userId: string;
}

export interface AdminOrderDetailRecord extends AdminOrderRecord {
  items: OrderItemRecord[];
  payments: PaymentRecord[];
}

export interface AdminProfileRecord {
  id: string;
  email: string | null;
  fullName: string | null;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

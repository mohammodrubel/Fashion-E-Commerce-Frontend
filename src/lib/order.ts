// Shapes returned by the order and checkout APIs. Decimal columns arrive as strings.

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNED"

export type PaymentStatus =
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED"

export type PaymentMethod = "COD" | "EPS"

type Money = string | number

export interface OrderItem {
  id: string
  productId: string | null
  productName: string
  image: string | null
  sizeName: string
  colorName: string
  sku: string
  originalUnitPrice: Money
  productDiscount: Money
  unitPrice: Money
  quantity: number
  couponDiscount: Money
  total: Money
}

export interface PaymentTransaction {
  id: string
  merchantTransactionId: string
  gatewayTransactionId: string | null
  status: string
  amount: Money
  financialEntity: string | null
  failureReason: string | null
  verifiedAt: string | null
  createdAt: string
}

export interface Order {
  id: string
  orderNumber: string
  status: OrderStatus
  paymentStatus: PaymentStatus
  paymentMethod: PaymentMethod
  originalSubtotal: Money
  productDiscount: Money
  subtotal: Money
  couponDiscount: Money
  shippingCost: Money
  shippingDiscount: Money
  total: Money
  refundedAmount: Money
  couponCode: string | null
  couponTitle: string | null
  customerName: string
  customerEmail: string
  customerPhone: string | null
  shippingMethodName: string | null
  shippingName: string
  shippingPhone: string
  shippingAddress: string
  shippingCity: string
  shippingDistrict: string | null
  shippingPostalCode: string | null
  customerNote: string | null
  cancelReason: string | null
  expiresAt: string | null
  createdAt: string
  items: OrderItem[]
}

export interface OrderDetail extends Order {
  transactions: PaymentTransaction[]
  history: {
    id: string
    status: OrderStatus
    paymentStatus: PaymentStatus
    note: string | null
    createdAt: string
  }[]
  refunds: {
    id: string
    amount: Money
    reason: string | null
    reference: string | null
    createdAt: string
  }[]
}

export interface CustomerOrder extends OrderDetail {
  canCancel: boolean
  canRetryPayment: boolean
}

export interface AdminOrder extends OrderDetail {
  needsAttention: string | null
  allowedStatuses: OrderStatus[]
  canMarkPaid: boolean
  refundableAmount: number
}

export interface QuoteItem {
  productId: string
  variantId: string | null
  sizeId?: string
  colorId?: string
  quantity: number
  name: string
  slug: string
  image: string | null
  sizeName: string
  colorName: string
  stock: number
  originalUnitPrice: number
  productDiscount: number
  unitPrice: number
  lineTotal: number
  couponDiscount: number
  error: string | null
}

export interface PriceSummary {
  originalSubtotal: number
  productDiscount: number
  subtotal: number
  couponDiscount: number
  shippingCost: number
  shippingDiscount: number
  total: number
}

export interface Quote {
  items: QuoteItem[]
  summary: PriceSummary & { eligibleSubtotal: number }
  coupon: { code: string; title: string | null; applied: boolean; message: string } | null
  shippingMethods: {
    id: string
    name: string
    zone: string
    price: number
    estimatedDays: string | null
  }[]
  shippingMethodId: string | null
  valid: boolean
  errors: string[]
}

export const STATUS_LABEL: Record<OrderStatus | PaymentStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  RETURNED: "Returned",
  PAID: "Paid",
  FAILED: "Failed",
  REFUNDED: "Refunded",
  PARTIALLY_REFUNDED: "Partially Refunded",
}

export const STATUS_STYLE: Record<OrderStatus | PaymentStatus, string> = {
  PENDING: "bg-gray-100 text-gray-600",
  CONFIRMED: "bg-blue-50 text-blue-700",
  PROCESSING: "bg-amber-50 text-amber-700",
  SHIPPED: "bg-indigo-50 text-indigo-700",
  DELIVERED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-red-50 text-red-600",
  RETURNED: "bg-orange-50 text-orange-700",
  PAID: "bg-emerald-50 text-emerald-700",
  FAILED: "bg-red-50 text-red-700",
  REFUNDED: "bg-teal-50 text-teal-700",
  PARTIALLY_REFUNDED: "bg-teal-50 text-teal-700",
}

export const paymentMethodLabel = (method: PaymentMethod) =>
  method === "COD" ? "Cash on Delivery" : "EPS Online Payment"

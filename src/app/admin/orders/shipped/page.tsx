import { OrderList } from "@/components/admin/orders/order-list"

export default function ShippedOrdersPage() {
  return (
    <OrderList
      status="SHIPPED"
      title="Shipped Orders"
      description="Orders on their way to customers"
    />
  )
}

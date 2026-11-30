import { OrderList } from "@/components/admin/orders/order-list"

export default function DeliveredOrdersPage() {
  return (
    <OrderList
      status="DELIVERED"
      title="Delivered Orders"
      description="Successfully delivered orders"
    />
  )
}

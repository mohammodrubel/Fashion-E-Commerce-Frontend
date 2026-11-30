import { OrderList } from "@/components/admin/orders/order-list"

export default function PendingOrdersPage() {
  return (
    <OrderList
      status="PENDING"
      title="Pending Orders"
      description="Orders awaiting confirmation"
    />
  )
}

import { OrderList } from "@/components/admin/orders/order-list"

export default function CancelledOrdersPage() {
  return (
    <OrderList
      status="CANCELLED"
      title="Cancelled Orders"
      description="Orders that were cancelled"
    />
  )
}

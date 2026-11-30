import { OrderList } from "@/components/admin/orders/order-list"

export default function ProcessingOrdersPage() {
  return (
    <OrderList
      status="PROCESSING"
      title="Processing Orders"
      description="Orders currently being prepared"
    />
  )
}

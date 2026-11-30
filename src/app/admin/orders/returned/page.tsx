import { OrderList } from "@/components/admin/orders/order-list"

export default function ReturnedOrdersPage() {
  return (
    <OrderList
      status="RETURNED"
      title="Returned Orders"
      description="Orders returned by customers"
    />
  )
}

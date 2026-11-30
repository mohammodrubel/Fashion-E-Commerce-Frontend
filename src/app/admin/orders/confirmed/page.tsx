import { OrderList } from "@/components/admin/orders/order-list"

export default function ConfirmedOrdersPage() {
  return (
    <OrderList
      status="CONFIRMED"
      title="Confirmed Orders"
      description="Orders confirmed and ready to process"
    />
  )
}

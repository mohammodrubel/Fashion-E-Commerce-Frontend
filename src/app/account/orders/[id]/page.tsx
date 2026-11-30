"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { ArrowLeft, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { OrderDetails } from "@/components/shared/order-details"
import { StatusBadge } from "@/components/shared/status-badge"
import {
  useCancelMyOrderMutation,
  useGetMyOrderQuery,
  useRetryPaymentMutation,
  useVerifyPaymentMutation,
} from "@/redux/fetchers/order/orderApi"
import { getErrorMessage } from "@/lib/get-error-message"
import type { CustomerOrder } from "@/lib/order"

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data, isLoading, isError } = useGetMyOrderQuery(id, { refetchOnMountOrArgChange: true })
  const [cancelOrder, { isLoading: isCancelling }] = useCancelMyOrderMutation()
  const [retryPayment, { isLoading: isRetrying }] = useRetryPaymentMutation()
  const [verifyPayment, { isLoading: isVerifying }] = useVerifyPaymentMutation()
  const order: CustomerOrder | undefined = data?.data

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || !order) {
    return (
      <div className="bg-white rounded-xl border border-border/50 py-16 flex flex-col items-center gap-3">
        <p className="font-medium text-foreground" style={{ fontSize: "14px" }}>Order not found</p>
        <Button render={<Link href="/account/orders" />} variant="outline" className="btn-label h-9">
          Back to My Orders
        </Button>
      </div>
    )
  }

  async function handleCancel() {
    if (!confirm("Cancel this order?")) return
    try {
      await cancelOrder({ id }).unwrap()
      toast.success("Order cancelled")
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not cancel this order."))
    }
  }

  async function handleRetry() {
    try {
      const result = await retryPayment(id).unwrap()
      window.location.assign(result.data.redirectUrl)
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not start the payment."))
    }
  }

  async function handleVerify() {
    try {
      const result = await verifyPayment(id).unwrap()
      if (result.data.paymentStatus === "PAID") toast.success("Payment confirmed")
      else toast.info("No completed payment found yet.")
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not check the payment."))
    }
  }

  const awaitingPayment = order.paymentMethod === "EPS" && order.paymentStatus !== "PAID"

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/account/orders"
            className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
            style={{ fontSize: "12px" }}
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} /> My Orders
          </Link>
          <h1 className="font-semibold text-foreground mt-1" style={{ fontSize: "20px" }}>{order.orderNumber}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            <span className="text-muted-foreground" style={{ fontSize: "11px" }}>Payment:</span>
            <StatusBadge status={order.paymentStatus} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {order.canRetryPayment && (
            <Button className="btn-label h-9" onClick={handleRetry} disabled={isRetrying}>
              {isRetrying && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Pay Now
            </Button>
          )}
          {awaitingPayment && order.transactions.length > 0 && (
            <Button variant="outline" className="btn-label h-9" onClick={handleVerify} disabled={isVerifying}>
              {isVerifying && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Check Payment
            </Button>
          )}
          {order.canCancel && (
            <Button variant="outline" className="btn-label h-9 text-destructive" onClick={handleCancel} disabled={isCancelling}>
              {isCancelling && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Cancel Order
            </Button>
          )}
        </div>
      </div>

      {order.canRetryPayment && order.expiresAt && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800" style={{ fontSize: "12px" }}>
          Complete payment before {new Date(order.expiresAt).toLocaleString("en-GB")} or this order will be cancelled.
        </p>
      )}

      <OrderDetails order={order} />
    </div>
  )
}

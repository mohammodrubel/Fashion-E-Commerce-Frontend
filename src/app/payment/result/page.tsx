"use client"

import { Suspense, useEffect, useRef } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react"
import { toast } from "sonner"
import { SiteHeader } from "@/components/home/site-header"
import { SiteFooter } from "@/components/shared/footer"
import { Button } from "@/components/ui/button"
import { useRequireAuth } from "@/lib/useRequireAuth"
import {
  useGetMyOrderQuery,
  useRetryPaymentMutation,
  useVerifyPaymentMutation,
} from "@/redux/fetchers/order/orderApi"
import { getErrorMessage } from "@/lib/get-error-message"
import { formatPrice } from "@/lib/price"
import type { CustomerOrder } from "@/lib/order"

function Message({
  icon,
  title,
  text,
  children,
}: {
  icon: React.ReactNode
  title: string
  text: string
  children?: React.ReactNode
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-20 text-center" role="status">
      {icon}
      <h1 className="text-page-title text-foreground">{title}</h1>
      <p className="font-body text-muted-foreground" style={{ fontSize: "14px" }}>{text}</p>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-3">{children}</div>
    </div>
  )
}

const spinner = <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" strokeWidth={1.5} />

// What the customer sees comes from the order as the server verified it; the
// address bar only says which order to look at.
function PaymentResult() {
  const orderId = useSearchParams().get("order")
  const { ready } = useRequireAuth()
  const { data, isLoading, isError } = useGetMyOrderQuery(orderId ?? "", {
    skip: !ready || !orderId,
    refetchOnMountOrArgChange: true,
  })
  const order: CustomerOrder | undefined = data?.data
  const [verifyPayment, { isLoading: isVerifying }] = useVerifyPaymentMutation()
  const [retryPayment, { isLoading: isRetrying }] = useRetryPaymentMutation()

  // One automatic re-check in case EPS confirmed a moment after the redirect.
  const checked = useRef(false)
  const pending = order?.paymentStatus === "PENDING" && order.status === "PENDING"
  useEffect(() => {
    if (!pending || !orderId || checked.current) return
    checked.current = true
    verifyPayment(orderId)
  }, [pending, orderId, verifyPayment])

  const viewOrder = order && (
    <Button render={<Link href={`/account/orders/${order.id}`} />} variant="outline" className="btn-label h-10">
      View Order
    </Button>
  )

  async function handleRetry() {
    if (!order) return
    try {
      const result = await retryPayment(order.id).unwrap()
      window.location.assign(result.data.redirectUrl)
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not start the payment."))
    }
  }

  async function handleCheck() {
    if (!order) return
    try {
      await verifyPayment(order.id).unwrap()
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not check the payment."))
    }
  }

  if (!orderId || isError) {
    return (
      <Message
        icon={<XCircle className="h-10 w-10 text-destructive" strokeWidth={1.5} />}
        title="Order not found"
        text="We could not match this payment to one of your orders."
      >
        <Button render={<Link href="/account/orders" />} variant="outline" className="btn-label h-10">
          My Orders
        </Button>
      </Message>
    )
  }

  if (!ready || isLoading || !order) {
    return <Message icon={spinner} title="Checking payment" text="Please wait a moment." />
  }

  if (order.paymentStatus === "PAID" && order.status !== "CANCELLED") {
    return (
      <Message
        icon={<CheckCircle2 className="h-10 w-10 text-emerald-600" strokeWidth={1.5} />}
        title="Payment successful"
        text={`We received ${formatPrice(order.total)} for order ${order.orderNumber}.`}
      >
        {viewOrder}
        <Button render={<Link href="/shop" />} className="btn-label h-10">Continue Shopping</Button>
      </Message>
    )
  }

  if (order.paymentStatus === "PAID") {
    return (
      <Message
        icon={<Clock className="h-10 w-10 text-amber-600" strokeWidth={1.5} />}
        title="Payment received, order cancelled"
        text={`Order ${order.orderNumber} was cancelled before the payment arrived. We will refund you.`}
      >
        {viewOrder}
      </Message>
    )
  }

  if (isVerifying) {
    return <Message icon={spinner} title="Checking payment" text="Confirming with EPS." />
  }

  const failed = order.paymentStatus === "FAILED" || order.paymentStatus === "CANCELLED"
  return (
    <Message
      icon={
        failed ? (
          <XCircle className="h-10 w-10 text-destructive" strokeWidth={1.5} />
        ) : (
          <Clock className="h-10 w-10 text-amber-600" strokeWidth={1.5} />
        )
      }
      title={
        order.status === "CANCELLED"
          ? "Order cancelled"
          : order.paymentStatus === "CANCELLED"
            ? "Payment cancelled"
            : failed
              ? "Payment failed"
              : "Payment not confirmed yet"
      }
      text={
        order.canRetryPayment
          ? `Order ${order.orderNumber} is saved. You can pay now, before it expires.`
          : `Order ${order.orderNumber} has not been paid.`
      }
    >
      {order.canRetryPayment && (
        <Button className="btn-label h-10" onClick={handleRetry} disabled={isRetrying}>
          {isRetrying && <Loader2 className="h-4 w-4 animate-spin" />}
          Try Payment Again
        </Button>
      )}
      {order.status !== "CANCELLED" && (
        <Button variant="outline" className="btn-label h-10" onClick={handleCheck}>
          Check Status
        </Button>
      )}
      {viewOrder}
    </Message>
  )
}

export default function PaymentResultPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <div className="px-6">
        <Suspense fallback={<Message icon={spinner} title="Checking payment" text="Please wait a moment." />}>
          <PaymentResult />
        </Suspense>
      </div>
      <SiteFooter />
    </main>
  )
}

"use client"

import { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { AlertTriangle, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { PageHeader } from "@/components/admin/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { OrderDetails, Panel } from "@/components/shared/order-details"
import { StatusBadge } from "@/components/shared/status-badge"
import {
  useGetSingleOrderQuery,
  useMarkOrderPaidMutation,
  useRefundOrderMutation,
  useUpdateOrderStatusMutation,
  useVerifyPaymentMutation,
} from "@/redux/fetchers/order/orderApi"
import { getErrorMessage } from "@/lib/get-error-message"
import { formatPrice } from "@/lib/price"
import { STATUS_LABEL, type AdminOrder, type OrderStatus } from "@/lib/order"

function Actions({ order }: { order: AdminOrder }) {
  const [updateStatus, { isLoading: isUpdating }] = useUpdateOrderStatusMutation()
  const [markPaid, { isLoading: isMarking }] = useMarkOrderPaidMutation()
  const [verifyPayment, { isLoading: isVerifying }] = useVerifyPaymentMutation()
  const [refundOrder, { isLoading: isRefunding }] = useRefundOrderMutation()

  const [status, setStatus] = useState<OrderStatus | "">("")
  const [note, setNote] = useState("")
  const [restock, setRestock] = useState(true)
  const [amount, setAmount] = useState("")
  const [reference, setReference] = useState("")
  const [reason, setReason] = useState("")

  async function run(action: () => Promise<unknown>, success: string, fallback: string) {
    try {
      await action()
      toast.success(success)
      return true
    } catch (err) {
      toast.error(getErrorMessage(err, fallback))
      return false
    }
  }

  async function handleStatus() {
    if (!status) return
    if (status === "CANCELLED" && !confirm("Cancel this order and return its stock?")) return
    const ok = await run(
      () =>
        updateStatus({
          id: order.id,
          status,
          note: note.trim() || undefined,
          ...(status === "RETURNED" ? { restock } : {}),
        }).unwrap(),
      "Order status updated",
      "Could not update the status."
    )
    if (ok) {
      setStatus("")
      setNote("")
    }
  }

  async function handleRefund(e: React.FormEvent) {
    e.preventDefault()
    const value = Number(amount)
    if (!(value > 0) || value > order.refundableAmount) {
      toast.error(`Enter an amount up to ${formatPrice(order.refundableAmount)}.`)
      return
    }
    if (!confirm(`Record a refund of ${formatPrice(value)}? Send the money in the EPS merchant portal or by hand: this only records it.`)) {
      return
    }
    const ok = await run(
      () =>
        refundOrder({
          id: order.id,
          amount: value,
          reference: reference.trim() || undefined,
          reason: reason.trim() || undefined,
        }).unwrap(),
      "Refund recorded",
      "Could not record the refund."
    )
    if (ok) {
      setAmount("")
      setReference("")
      setReason("")
    }
  }

  return (
    <>
      <Panel title="Manage Order">
        {order.allowedStatuses.length > 0 ? (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="next-status">Change status</Label>
              <select
                id="next-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as OrderStatus | "")}
                className="w-full px-3 py-2 rounded-lg border border-border/60 bg-white text-foreground"
                style={{ fontSize: "13px" }}
              >
                <option value="">Select new status</option>
                {order.allowedStatuses.map((s) => (
                  <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                ))}
              </select>
            </div>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" aria-label="Status note" maxLength={300} />
            {status === "RETURNED" && (
              <label className="flex items-center gap-2 text-foreground" style={{ fontSize: "12px" }}>
                <input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} />
                Put returned items back into stock
              </label>
            )}
            <Button className="w-full" onClick={handleStatus} disabled={!status || isUpdating}>
              {isUpdating && <Loader2 className="size-4 animate-spin" />}
              Update Status
            </Button>
          </div>
        ) : (
          <p className="text-muted-foreground" style={{ fontSize: "12px" }}>No further status changes.</p>
        )}

        {order.canMarkPaid && (
          <Button
            variant="outline"
            className="mt-3 w-full"
            disabled={isMarking}
            onClick={() => {
              if (!confirm("Confirm that the cash payment was received?")) return
              run(() => markPaid(order.id).unwrap(), "Payment marked as received", "Could not update the payment.")
            }}
          >
            Mark Cash Received
          </Button>
        )}
        {order.paymentMethod === "EPS" && order.transactions.length > 0 && (
          <Button
            variant="outline"
            className="mt-3 w-full"
            disabled={isVerifying}
            onClick={() =>
              run(() => verifyPayment(order.id).unwrap(), "Payment status checked with EPS", "Could not reach EPS.")
            }
          >
            {isVerifying && <Loader2 className="size-4 animate-spin" />}
            Re-check Payment with EPS
          </Button>
        )}
      </Panel>

      {order.refundableAmount > 0 && (
        <Panel title="Record Refund">
          <form onSubmit={handleRefund} className="space-y-3">
            <p className="text-muted-foreground" style={{ fontSize: "12px" }}>
              Up to {formatPrice(order.refundableAmount)}. EPS has no refund API: send the money first, then record it here.
            </p>
            <Input type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" aria-label="Refund amount" />
            <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Refund reference (optional)" aria-label="Refund reference" maxLength={100} />
            <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional)" aria-label="Refund reason" maxLength={300} />
            <Button type="submit" variant="outline" className="w-full" disabled={isRefunding || !amount}>
              {isRefunding && <Loader2 className="size-4 animate-spin" />}
              Record Refund
            </Button>
          </form>
        </Panel>
      )}
    </>
  )
}

export default function AdminOrderPage() {
  const { id } = useParams<{ id: string }>()
  const { data, isLoading, isError } = useGetSingleOrderQuery(id, { refetchOnMountOrArgChange: true })
  const order: AdminOrder | undefined = data?.data

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || !order) {
    return (
      <div className="py-16 text-center">
        <p className="text-foreground font-medium">Order not found</p>
        <Button render={<Link href="/admin/orders" />} variant="outline" className="mt-3">All Orders</Button>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={order.orderNumber}
        description={`Placed ${new Date(order.createdAt).toLocaleString("en-GB")}`}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Orders", href: "/admin/orders" },
          { label: order.orderNumber },
        ]}
        actions={
          <>
            <StatusBadge status={order.status} />
            <StatusBadge status={order.paymentStatus} />
          </>
        }
      />

      {order.needsAttention && (
        <p role="alert" className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800" style={{ fontSize: "13px" }}>
          <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
          {order.needsAttention}
        </p>
      )}
      {order.cancelReason && (
        <p className="text-muted-foreground" style={{ fontSize: "12px" }}>Cancellation reason: {order.cancelReason}</p>
      )}

      <OrderDetails
        order={order}
        aside={
          <>
            <Panel title="Customer">
              <div className="text-foreground space-y-0.5" style={{ fontSize: "12px" }}>
                <p className="font-medium">{order.customerName}</p>
                <p>{order.customerEmail}</p>
                {order.customerPhone && <p>{order.customerPhone}</p>}
              </div>
            </Panel>
            <Actions order={order} />
          </>
        }
      />
    </div>
  )
}

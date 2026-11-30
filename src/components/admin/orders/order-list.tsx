"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { AlertTriangle, Eye, Search } from "lucide-react"
import { PageHeader } from "@/components/admin/page-header"
import { TableSkeletonRows } from "@/components/admin/table-skeleton-rows"
import { Pager } from "@/components/shared/pager"
import { StatusBadge } from "@/components/shared/status-badge"
import { useGetAllOrdersQuery, useGetOrderStatsQuery } from "@/redux/fetchers/order/orderApi"
import { formatPrice } from "@/lib/price"
import { paymentMethodLabel, STATUS_LABEL, type Order, type OrderStatus, type PaymentStatus } from "@/lib/order"

const ORDER_STATUSES: OrderStatus[] = [
  "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED",
]
const PAYMENT_STATUSES: PaymentStatus[] = [
  "PENDING", "PAID", "FAILED", "CANCELLED", "REFUNDED", "PARTIALLY_REFUNDED",
]

const SELECT =
  "px-3 py-2 rounded-lg border border-border/60 bg-[var(--muted)] text-foreground focus:outline-none focus:border-border focus:bg-white transition-colors"

type AdminListOrder = Order & { needsAttention: string | null }

/** The admin order table. `status` fixes the list to one order status. */
export function OrderList({
  status,
  title,
  description,
}: {
  status?: OrderStatus
  title: string
  description: string
}) {
  const [searchInput, setSearchInput] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [paymentStatus, setPaymentStatus] = useState("")
  const [needsAttention, setNeedsAttention] = useState(false)
  const [page, setPage] = useState(1)

  useEffect(() => {
    const t = setTimeout(() => setSearchTerm(searchInput.trim()), 400)
    return () => clearTimeout(t)
  }, [searchInput])

  const activeStatus = status ?? statusFilter
  const { data, isLoading, isError } = useGetAllOrdersQuery(
    {
      page,
      limit: 10,
      ...(searchTerm ? { searchTerm } : {}),
      ...(activeStatus ? { status: activeStatus } : {}),
      ...(paymentStatus ? { paymentStatus } : {}),
      ...(needsAttention ? { needsAttention: "true" as const } : {}),
    },
    { refetchOnMountOrArgChange: true }
  )
  const { data: statsData } = useGetOrderStatsQuery(undefined, { refetchOnMountOrArgChange: true })
  const stats = statsData?.data

  const orders: AdminListOrder[] = data?.data ?? []
  const meta = data?.meta ?? { total: 0, totalPage: 1 }

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Orders", href: status ? "/admin/orders" : undefined },
          ...(status ? [{ label: STATUS_LABEL[status] }] : []),
        ]}
      />

      {!status && (
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
          {ORDER_STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => { setStatusFilter(statusFilter === s ? "" : s); setPage(1) }}
              aria-pressed={statusFilter === s}
              className={`bg-white rounded-xl border p-3 text-left ${statusFilter === s ? "border-primary" : "border-border/50"}`}
            >
              <span className="block font-semibold text-foreground" style={{ fontSize: "16px" }}>
                {stats?.byStatus?.[s] ?? 0}
              </span>
              <span className="text-muted-foreground" style={{ fontSize: "10px" }}>{STATUS_LABEL[s]}</span>
            </button>
          ))}
        </div>
      )}

      {Boolean(stats?.needsAttention) && (
        <button
          type="button"
          onClick={() => { setNeedsAttention((v) => !v); setPage(1) }}
          className="flex w-full items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-left text-amber-800"
          style={{ fontSize: "12px" }}
        >
          <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
          {stats.needsAttention} order(s) need attention (refund or payment check).
          <span className="ml-auto underline">{needsAttention ? "Show all" : "Show"}</span>
        </button>
      )}

      <div className="bg-white rounded-xl border border-border/50 p-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => { setSearchInput(e.target.value); setPage(1) }}
              placeholder="Search by order number, customer, email, phone…"
              aria-label="Search orders"
              className={`w-full pl-9 pr-4 ${SELECT}`}
              style={{ fontSize: "13px" }}
            />
          </div>
          {!status && (
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
              aria-label="Order status"
              className={SELECT}
              style={{ fontSize: "13px" }}
            >
              <option value="">All order statuses</option>
              {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          )}
          <select
            value={paymentStatus}
            onChange={(e) => { setPaymentStatus(e.target.value); setPage(1) }}
            aria-label="Payment status"
            className={SELECT}
            style={{ fontSize: "13px" }}
          >
            <option value="">All payment statuses</option>
            {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: "1px solid var(--accent)" }}>
                {["Order", "Customer", "Date", "Items", "Total", "Payment", "Status", ""].map((h, i) => (
                  <th
                    key={h || i}
                    className="text-left px-5 py-3.5 text-muted-foreground font-medium whitespace-nowrap"
                    style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.07em" }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading && <TableSkeletonRows columns={8} />}
              {!isLoading && orders.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-muted-foreground" style={{ fontSize: "13px" }}>
                    {isError ? "Could not load orders." : "No orders found."}
                  </td>
                </tr>
              )}
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-[var(--muted)] transition-colors border-b border-[var(--accent)] last:border-0">
                  <td className="px-5 py-3.5">
                    <span className="flex items-center gap-1.5 font-semibold text-foreground whitespace-nowrap" style={{ fontSize: "13px" }}>
                      {order.orderNumber}
                      {order.needsAttention && (
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-label={order.needsAttention} />
                      )}
                    </span>
                  </td>
                  <td className="px-5 py-3.5" style={{ fontSize: "12px" }}>
                    <p className="text-foreground whitespace-nowrap">{order.customerName}</p>
                    <p className="text-muted-foreground">{order.customerEmail}</p>
                  </td>
                  <td className="px-5 py-3.5 text-muted-foreground whitespace-nowrap" style={{ fontSize: "12px" }}>
                    {new Date(order.createdAt).toLocaleDateString("en-GB")}
                  </td>
                  <td className="px-5 py-3.5 text-muted-foreground" style={{ fontSize: "13px" }}>
                    {order.items.reduce((sum, i) => sum + i.quantity, 0)}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap" style={{ fontSize: "13px" }}>
                    <p className="font-medium text-foreground">{formatPrice(order.total)}</p>
                    {order.couponCode && (
                      <p className="font-mono text-muted-foreground" style={{ fontSize: "11px" }}>{order.couponCode}</p>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={order.paymentStatus} />
                    <p className="text-muted-foreground mt-0.5 whitespace-nowrap" style={{ fontSize: "11px" }}>
                      {paymentMethodLabel(order.paymentMethod)}
                    </p>
                  </td>
                  <td className="px-5 py-3.5"><StatusBadge status={order.status} /></td>
                  <td className="px-5 py-3.5">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border/60 text-muted-foreground hover:text-foreground hover:bg-[var(--muted)] transition-colors"
                      style={{ fontSize: "11px" }}
                    >
                      <Eye className="w-3.5 h-3.5" strokeWidth={1.5} /> View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-5 py-3.5" style={{ borderTop: "1px solid var(--accent)" }}>
          <span className="text-muted-foreground" style={{ fontSize: "12px" }}>
            Showing {orders.length} of {meta.total ?? 0} orders
          </span>
          <Pager page={page} totalPage={meta.totalPage ?? 1} onChange={setPage} />
        </div>
      </div>
    </div>
  )
}

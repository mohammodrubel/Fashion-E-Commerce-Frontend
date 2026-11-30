"use client"

import { useState } from "react"
import Link from "next/link"
import { ChevronRight, Package } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Pager } from "@/components/shared/pager"
import { StatusBadge } from "@/components/shared/status-badge"
import { useGetMyOrdersQuery } from "@/redux/fetchers/order/orderApi"
import { formatPrice } from "@/lib/price"
import type { Order } from "@/lib/order"

export default function OrdersPage() {
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, refetch } = useGetMyOrdersQuery(
    { page, limit: 10 },
    { refetchOnMountOrArgChange: true }
  )
  const orders: Order[] = data?.data ?? []
  const totalPage: number = data?.meta?.totalPage ?? 1

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-semibold text-foreground" style={{ fontSize: "20px" }}>My Orders</h1>
        <p className="text-muted-foreground mt-0.5" style={{ fontSize: "13px" }}>
          Track and manage your orders
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="bg-white rounded-xl border border-border/50 py-12 flex flex-col items-center gap-3">
          <p className="text-muted-foreground" style={{ fontSize: "13px" }}>Could not load your orders.</p>
          <Button variant="outline" className="btn-label h-9" onClick={() => refetch()}>Try Again</Button>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-xl border border-border/50 py-20 flex flex-col items-center gap-3 text-center">
          <div className="w-12 h-12 rounded-full flex items-center justify-center bg-primary/10">
            <Package className="w-6 h-6 text-primary" strokeWidth={1.5} />
          </div>
          <p className="font-medium text-foreground" style={{ fontSize: "14px" }}>You don&apos;t have any orders yet</p>
          <p className="text-muted-foreground" style={{ fontSize: "12px" }}>
            When you place an order, it will show up here.
          </p>
          <Button render={<Link href="/shop" />} variant="outline" className="btn-label mt-2 h-9">
            Continue Shopping
          </Button>
        </div>
      ) : (
        <>
          <ul className="space-y-3">
            {orders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/account/orders/${order.id}`}
                  className="flex items-center gap-4 bg-white rounded-xl border border-border/50 p-4 hover:border-border transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground" style={{ fontSize: "13px" }}>{order.orderNumber}</p>
                    <p className="text-muted-foreground truncate" style={{ fontSize: "12px" }}>
                      {new Date(order.createdAt).toLocaleDateString("en-GB")} ·{" "}
                      {order.items.map((i) => `${i.productName} × ${i.quantity}`).join(", ")}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <StatusBadge status={order.status} />
                      <span className="text-muted-foreground" style={{ fontSize: "11px" }}>Payment:</span>
                      <StatusBadge status={order.paymentStatus} />
                    </div>
                  </div>
                  <p className="shrink-0 font-semibold text-foreground" style={{ fontSize: "14px" }}>
                    {formatPrice(order.total)}
                  </p>
                  <ChevronRight className="w-4 h-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                </Link>
              </li>
            ))}
          </ul>
          {totalPage > 1 && (
            <div className="flex justify-end">
              <Pager page={page} totalPage={totalPage} onChange={setPage} />
            </div>
          )}
        </>
      )}
    </div>
  )
}

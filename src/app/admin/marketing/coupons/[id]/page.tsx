"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { Pencil } from "lucide-react"
import { PageHeader } from "@/components/admin/page-header"
import { CouponStateBadge, type CouponState } from "@/components/admin/coupons/coupon-state"
import { Panel } from "@/components/shared/order-details"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useGetSingleCouponQuery } from "@/redux/fetchers/coupon/couponApi"
import { useGetAllCategoriesQuery } from "@/redux/fetchers/category/categoryApi"
import { useGetAllProductsQuery } from "@/redux/fetchers/product/productApi"
import { formatPrice } from "@/lib/price"
import type { PaymentStatus } from "@/lib/order"

interface CouponDetail {
  code: string
  title: string
  description: string | null
  discountType: "PERCENTAGE" | "FIXED"
  discountValue: string
  minPurchaseAmount: string
  maxDiscountAmount: string | null
  startsAt: string
  expiresAt: string
  totalUsageLimit: number | null
  perCustomerLimit: number | null
  freeShipping: boolean
  applicableProductIds: string[]
  applicableCategoryIds: string[]
  excludedProductIds: string[]
  excludedCategoryIds: string[]
  state: CouponState
  usage: { used: number; reserved: number; remaining: number | null; totalDiscountGiven: number }
  redemptions: {
    id: string
    status: "RESERVED" | "REDEEMED"
    discountAmount: string
    createdAt: string
    user: { id: string; name: string; email: string }
    order: { id: string; orderNumber: string; total: string; paymentStatus: PaymentStatus }
  }[]
}

export default function CouponDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data, isLoading, isError } = useGetSingleCouponQuery(id, { refetchOnMountOrArgChange: true })
  const { data: categoryData } = useGetAllCategoriesQuery(undefined)
  const { data: productData } = useGetAllProductsQuery({ limit: 1000, sort: "name", order: "asc" })
  const coupon: CouponDetail | undefined = data?.data

  if (isLoading) return <Skeleton className="h-80 w-full rounded-xl" />
  if (isError || !coupon) {
    return <p className="py-16 text-center text-muted-foreground">Coupon not found.</p>
  }

  const names = (ids: string[], list: { id: string; name: string }[] = []) =>
    ids.map((x) => list.find((item) => item.id === x)?.name ?? "Removed item").join(", ")

  const rules: [string, string][] = [
    [
      "Discount",
      [
        Number(coupon.discountValue) > 0
          ? coupon.discountType === "PERCENTAGE"
            ? `${Number(coupon.discountValue)}%`
            : formatPrice(coupon.discountValue)
          : "",
        coupon.freeShipping ? "Free shipping" : "",
      ].filter(Boolean).join(" + "),
    ],
    ["Minimum purchase", Number(coupon.minPurchaseAmount) ? formatPrice(coupon.minPurchaseAmount) : "None"],
    ["Maximum discount", coupon.maxDiscountAmount ? formatPrice(coupon.maxDiscountAmount) : "None"],
    ["Starts", new Date(coupon.startsAt).toLocaleString("en-GB")],
    ["Expires", new Date(coupon.expiresAt).toLocaleString("en-GB")],
    ["Total limit", coupon.totalUsageLimit?.toString() ?? "Unlimited"],
    ["Per customer", coupon.perCustomerLimit?.toString() ?? "Unlimited"],
    ["Applicable products", names(coupon.applicableProductIds, productData?.data) || "All"],
    ["Applicable categories", names(coupon.applicableCategoryIds, categoryData?.data) || "All"],
    ["Excluded products", names(coupon.excludedProductIds, productData?.data) || "None"],
    ["Excluded categories", names(coupon.excludedCategoryIds, categoryData?.data) || "None"],
  ]

  const stats = [
    { label: "Total uses", value: String(coupon.usage.used) },
    { label: "Awaiting payment", value: String(coupon.usage.reserved) },
    { label: "Remaining uses", value: coupon.usage.remaining === null ? "Unlimited" : String(coupon.usage.remaining) },
    { label: "Total discount given", value: formatPrice(coupon.usage.totalDiscountGiven) },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title={coupon.code}
        description={coupon.title}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Coupons", href: "/admin/marketing/coupons" },
          { label: coupon.code },
        ]}
        actions={
          <>
            <CouponStateBadge state={coupon.state} />
            <Button render={<Link href={`/admin/marketing/coupons/${id}/edit`} />}>
              <Pencil data-icon="inline-start" /> Edit
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {stats.map((card) => (
          <div key={card.label} className="bg-white rounded-xl border border-border/50 p-4">
            <p className="text-muted-foreground" style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.07em" }}>{card.label}</p>
            <p className="font-semibold text-foreground mt-1" style={{ fontSize: "22px" }}>{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 min-w-0">
          <Panel title="Customers who used this coupon">
            {coupon.redemptions.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground" style={{ fontSize: "13px" }}>Not used yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full" style={{ fontSize: "12px" }}>
                  <thead>
                    <tr className="text-left text-muted-foreground">
                      {["Customer", "Order", "Discount", "Payment", "Use", "Date"].map((h) => (
                        <th key={h} className="py-2 pr-4 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {coupon.redemptions.map((r) => (
                      <tr key={r.id} className="border-t border-border/50">
                        <td className="py-2.5 pr-4">
                          <p className="text-foreground">{r.user.name}</p>
                          <p className="text-muted-foreground">{r.user.email}</p>
                        </td>
                        <td className="py-2.5 pr-4">
                          <Link href={`/admin/orders/${r.order.id}`} className="text-foreground underline underline-offset-2 whitespace-nowrap">
                            {r.order.orderNumber}
                          </Link>
                        </td>
                        <td className="py-2.5 pr-4 text-foreground">{formatPrice(r.discountAmount)}</td>
                        <td className="py-2.5 pr-4"><StatusBadge status={r.order.paymentStatus} /></td>
                        <td className="py-2.5 pr-4 text-muted-foreground">{r.status === "REDEEMED" ? "Used" : "Reserved"}</td>
                        <td className="py-2.5 text-muted-foreground whitespace-nowrap">{new Date(r.createdAt).toLocaleDateString("en-GB")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>
        <Panel title="Rules">
          <dl className="space-y-2" style={{ fontSize: "12px" }}>
            {rules.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-muted-foreground shrink-0">{label}</dt>
                <dd className="text-foreground text-right">{value}</dd>
              </div>
            ))}
          </dl>
          {coupon.description && (
            <p className="mt-3 text-muted-foreground" style={{ fontSize: "12px" }}>{coupon.description}</p>
          )}
        </Panel>
      </div>
    </div>
  )
}

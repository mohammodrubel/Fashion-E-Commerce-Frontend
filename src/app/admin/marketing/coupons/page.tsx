"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Plus, Copy, Pencil, Trash2, Search, Eye } from "lucide-react"
import { toast } from "sonner"
import { PageHeader } from "@/components/admin/page-header"
import { TableSkeletonRows } from "@/components/admin/table-skeleton-rows"
import { CouponStateBadge, type CouponState } from "@/components/admin/coupons/coupon-state"
import { Pager } from "@/components/shared/pager"
import { Switch } from "@/components/ui/switch"
import {
  useDeleteCouponMutation,
  useGetAllCouponsQuery,
  useGetCouponStatsQuery,
  useSetCouponStatusMutation,
  type CouponQueryParams,
} from "@/redux/fetchers/coupon/couponApi"
import { copyText } from "@/lib/coupon"
import { formatPrice } from "@/lib/price"
import { getErrorMessage } from "@/lib/get-error-message"

interface CouponRow {
  id: string
  code: string
  title: string
  discountType: "PERCENTAGE" | "FIXED"
  discountValue: string
  minPurchaseAmount: string
  totalUsageLimit: number | null
  expiresAt: string
  isActive: boolean
  freeShipping: boolean
  state: CouponState
  usage: { used: number; reserved: number; remaining: number | null; totalDiscountGiven: number }
}

const SELECT = "px-3 py-2 rounded-lg border border-border/60 bg-white text-muted-foreground focus:outline-none"

export default function CouponsPage() {
  const [searchInput, setSearchInput] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [status, setStatus] = useState<CouponQueryParams["status"] | "">("")
  const [expiry, setExpiry] = useState<CouponQueryParams["expiry"] | "">("")
  const [page, setPage] = useState(1)

  useEffect(() => {
    const t = setTimeout(() => setSearchTerm(searchInput.trim()), 400)
    return () => clearTimeout(t)
  }, [searchInput])

  const { data, isLoading, isError } = useGetAllCouponsQuery(
    {
      page,
      limit: 10,
      ...(searchTerm ? { searchTerm } : {}),
      ...(status ? { status } : {}),
      ...(expiry ? { expiry } : {}),
    },
    { refetchOnMountOrArgChange: true }
  )
  const { data: statsData } = useGetCouponStatsQuery(undefined, { refetchOnMountOrArgChange: true })
  const [setCouponStatus, { isLoading: isToggling }] = useSetCouponStatusMutation()
  const [deleteCoupon, { isLoading: isDeleting }] = useDeleteCouponMutation()

  const coupons: CouponRow[] = data?.data ?? []
  const meta = data?.meta ?? { total: 0, totalPage: 1 }
  const stats = statsData?.data

  async function handleToggle(coupon: CouponRow, isActive: boolean) {
    try {
      await setCouponStatus({ id: coupon.id, isActive }).unwrap()
      toast.success(isActive ? `${coupon.code} activated` : `${coupon.code} deactivated`)
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update the coupon."))
    }
  }

  async function handleDelete(coupon: CouponRow) {
    if (!confirm(`Delete coupon ${coupon.code}? This cannot be undone.`)) return
    try {
      await deleteCoupon(coupon.id).unwrap()
      toast.success("Coupon deleted successfully")
      if (coupons.length === 1 && page > 1) setPage(page - 1)
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete the coupon."))
    }
  }

  async function handleCopy(code: string) {
    if (await copyText(code)) toast.success(`Code ${code} copied`)
    else toast.error("Could not copy the code")
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Discount Coupons"
        description="Create and manage promotional coupon codes"
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Marketing", href: "/admin/marketing" }, { label: "Coupons" }]}
        actions={
          <Link
            href="/admin/marketing/coupons/new"
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-white hover:opacity-90 transition-opacity"
            style={{ backgroundColor: "var(--primary)", fontSize: "13px" }}
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            Create Coupon
          </Link>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total Coupons", value: String(stats?.totalCoupons ?? 0), sub: "across all types" },
          { label: "Active", value: String(stats?.activeCoupons ?? 0), sub: "currently valid" },
          { label: "Total Uses", value: String(stats?.totalUses ?? 0), sub: "completed redemptions" },
          { label: "Discount Given", value: formatPrice(stats?.totalDiscountGiven ?? 0), sub: "through coupons" },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-xl border border-border/50 p-4">
            <p className="text-muted-foreground" style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.07em" }}>{card.label}</p>
            <p className="font-semibold text-foreground mt-1" style={{ fontSize: "22px" }}>{card.value}</p>
            <p className="text-muted-foreground" style={{ fontSize: "11px" }}>{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-border/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4" style={{ borderBottom: "1px solid var(--accent)" }}>
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => { setSearchInput(e.target.value); setPage(1) }}
              placeholder="Search by code..."
              aria-label="Search coupons by code"
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-border/60 bg-[var(--muted)] placeholder:text-muted-foreground focus:outline-none focus:border-primary/40"
              style={{ fontSize: "13px" }}
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={status}
              onChange={(e) => { setStatus(e.target.value as typeof status); setPage(1) }}
              aria-label="Filter by status"
              className={SELECT}
              style={{ fontSize: "13px" }}
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <select
              value={expiry}
              onChange={(e) => { setExpiry(e.target.value as typeof expiry); setPage(1) }}
              aria-label="Filter by expiration"
              className={SELECT}
              style={{ fontSize: "13px" }}
            >
              <option value="">Any Date</option>
              <option value="current">Running now</option>
              <option value="scheduled">Not started</option>
              <option value="expired">Expired</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: "1px solid var(--accent)" }}>
                {["Code", "Discount", "Min Order", "Usage / Limit", "Discount Given", "Expiry", "Status", "Actions"].map((h) => (
                  <th
                    key={h}
                    className="text-left px-5 py-3 text-muted-foreground font-medium whitespace-nowrap"
                    style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.07em" }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading && <TableSkeletonRows columns={8} />}
              {!isLoading && coupons.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-muted-foreground" style={{ fontSize: "13px" }}>
                    {isError ? "Could not load coupons." : "No coupons found."}
                  </td>
                </tr>
              )}
              {coupons.map((c) => {
                const taken = c.usage.used + c.usage.reserved
                const usagePct = c.totalUsageLimit ? Math.min((taken / c.totalUsageLimit) * 100, 100) : 0
                return (
                  <tr key={c.id} className="hover:bg-[var(--muted)] transition-colors border-b border-[var(--accent)] last:border-0">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <code
                          className="font-mono font-semibold tracking-wider px-2 py-0.5 rounded"
                          style={{ fontSize: "12px", backgroundColor: "var(--muted)", color: "var(--primary)", border: "1px dashed #C4849A" }}
                        >
                          {c.code}
                        </code>
                        <button
                          onClick={() => handleCopy(c.code)}
                          aria-label={`Copy ${c.code}`}
                          className="p-1 rounded hover:bg-[var(--accent)] transition-colors text-muted-foreground hover:text-foreground"
                        >
                          <Copy className="w-3 h-3" strokeWidth={1.5} />
                        </button>
                      </div>
                      <p className="text-muted-foreground mt-0.5" style={{ fontSize: "11px" }}>{c.title}</p>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="font-semibold text-foreground" style={{ fontSize: "14px" }}>
                        {Number(c.discountValue) > 0
                          ? c.discountType === "PERCENTAGE"
                            ? `${Number(c.discountValue)}%`
                            : formatPrice(c.discountValue)
                          : "—"}
                      </span>
                      {c.freeShipping && (
                        <p className="text-muted-foreground" style={{ fontSize: "11px" }}>Free shipping</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-foreground whitespace-nowrap" style={{ fontSize: "13px" }}>
                      {Number(c.minPurchaseAmount) ? formatPrice(c.minPurchaseAmount) : "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="space-y-1">
                        <span className="text-foreground whitespace-nowrap" style={{ fontSize: "13px" }}>
                          {c.usage.used} / {c.totalUsageLimit ?? "∞"}
                        </span>
                        {c.totalUsageLimit !== null && (
                          <div className="h-1.5 rounded-full w-24 overflow-hidden" style={{ backgroundColor: "var(--accent)" }}>
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${usagePct}%`, backgroundColor: usagePct >= 90 ? "#EF4444" : "var(--primary)" }}
                            />
                          </div>
                        )}
                        {c.usage.remaining !== null && (
                          <p className="text-muted-foreground" style={{ fontSize: "11px" }}>{c.usage.remaining} left</p>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-foreground whitespace-nowrap" style={{ fontSize: "13px" }}>
                      {formatPrice(c.usage.totalDiscountGiven)}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground whitespace-nowrap" style={{ fontSize: "13px" }}>
                      {new Date(c.expiresAt).toLocaleDateString("en-GB")}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={c.isActive}
                          disabled={isToggling}
                          onCheckedChange={(checked) => handleToggle(c, checked)}
                          aria-label={`Activate ${c.code}`}
                        />
                        <CouponStateBadge state={c.state} />
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1">
                        <Link
                          href={`/admin/marketing/coupons/${c.id}`}
                          aria-label={`View ${c.code}`}
                          className="p-1.5 rounded-lg hover:bg-[var(--accent)] transition-colors text-muted-foreground hover:text-foreground"
                        >
                          <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </Link>
                        <Link
                          href={`/admin/marketing/coupons/${c.id}/edit`}
                          aria-label={`Edit ${c.code}`}
                          className="p-1.5 rounded-lg hover:bg-[var(--accent)] transition-colors text-muted-foreground hover:text-foreground"
                        >
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </Link>
                        <button
                          onClick={() => handleDelete(c)}
                          disabled={isDeleting}
                          aria-label={`Delete ${c.code}`}
                          className="p-1.5 rounded-lg hover:bg-red-50 transition-colors text-muted-foreground hover:text-red-600 disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-5 py-4" style={{ borderTop: "1px solid var(--accent)" }}>
          <p className="text-muted-foreground" style={{ fontSize: "12px" }}>
            Showing {coupons.length} of {meta.total ?? 0} coupons
          </p>
          <Pager page={page} totalPage={meta.totalPage ?? 1} onChange={setPage} />
        </div>
      </div>
    </div>
  )
}

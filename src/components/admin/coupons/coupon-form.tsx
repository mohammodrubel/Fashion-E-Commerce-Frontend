"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Loader2, Save, X } from "lucide-react"
import { toast } from "sonner"
import { PageHeader } from "@/components/admin/page-header"
import { Panel } from "@/components/shared/order-details"
import { ScopePicker, type Option } from "@/components/admin/coupons/scope-picker"
import { Skeleton } from "@/components/ui/skeleton"
import {
  useCreateCouponMutation,
  useGetSingleCouponQuery,
  useUpdateCouponMutation,
} from "@/redux/fetchers/coupon/couponApi"
import { useGetAllCategoriesQuery } from "@/redux/fetchers/category/categoryApi"
import { useGetAllProductsQuery } from "@/redux/fetchers/product/productApi"
import {
  toCouponPayload,
  toLocalInput,
  validateCoupon,
  type CouponFormErrors,
  type CouponFormState,
} from "@/lib/coupon-form"
import { getErrorMessage } from "@/lib/get-error-message"

const INPUT = "w-full px-3 py-2.5 rounded-lg border border-border/60 bg-white text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors aria-invalid:border-destructive"
const LABEL = "block font-medium text-foreground mb-1.5"

// The coupon as returned by GET /coupon/:id.
type ApiCoupon = Omit<CouponFormState, "discountValue" | "minPurchaseAmount" | "maxDiscountAmount" | "totalUsageLimit" | "perCustomerLimit" | "description"> & {
  description: string | null
  discountValue: string
  minPurchaseAmount: string
  maxDiscountAmount: string | null
  totalUsageLimit: number | null
  perCustomerLimit: number | null
}

function initialState(coupon?: ApiCoupon): CouponFormState {
  if (!coupon) {
    const now = new Date()
    return {
      code: "",
      title: "",
      description: "",
      discountType: "PERCENTAGE",
      discountValue: "",
      minPurchaseAmount: "",
      maxDiscountAmount: "",
      startsAt: toLocalInput(now),
      expiresAt: toLocalInput(new Date(now.getTime() + 30 * 86400000)),
      totalUsageLimit: "",
      perCustomerLimit: "",
      applicableProductIds: [],
      applicableCategoryIds: [],
      excludedProductIds: [],
      excludedCategoryIds: [],
      freeShipping: false,
      isActive: true,
    }
  }
  const text = (value: string | number | null) => (value === null ? "" : String(Number(value)))
  return {
    code: coupon.code,
    title: coupon.title,
    description: coupon.description ?? "",
    discountType: coupon.discountType,
    discountValue: text(coupon.discountValue),
    minPurchaseAmount: Number(coupon.minPurchaseAmount) ? text(coupon.minPurchaseAmount) : "",
    maxDiscountAmount: text(coupon.maxDiscountAmount),
    startsAt: toLocalInput(coupon.startsAt),
    expiresAt: toLocalInput(coupon.expiresAt),
    totalUsageLimit: text(coupon.totalUsageLimit),
    perCustomerLimit: text(coupon.perCustomerLimit),
    applicableProductIds: coupon.applicableProductIds,
    applicableCategoryIds: coupon.applicableCategoryIds,
    excludedProductIds: coupon.excludedProductIds,
    excludedCategoryIds: coupon.excludedCategoryIds,
    freeShipping: coupon.freeShipping,
    isActive: coupon.isActive,
  }
}

export function CouponForm({ couponId }: { couponId?: string }) {
  const { data, isLoading, isError } = useGetSingleCouponQuery(couponId as string, {
    skip: !couponId,
    refetchOnMountOrArgChange: true,
  })

  if (couponId && isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    )
  }
  if (couponId && (isError || !data?.data)) {
    return <p className="py-16 text-center text-muted-foreground">Coupon not found.</p>
  }

  // Remounts with fresh state when a different coupon loads.
  return <CouponFields key={couponId ?? "new"} couponId={couponId} coupon={data?.data} />
}

function CouponFields({ couponId, coupon }: { couponId?: string; coupon?: ApiCoupon }) {
  const router = useRouter()
  const isEdit = Boolean(couponId)
  const [form, setForm] = useState<CouponFormState>(() => initialState(isEdit ? coupon : undefined))
  const [errors, setErrors] = useState<CouponFormErrors>({})

  const { data: categoryData } = useGetAllCategoriesQuery(undefined)
  const { data: productData } = useGetAllProductsQuery({ limit: 1000, sort: "name", order: "asc" })
  const categories: Option[] = categoryData?.data ?? []
  const products: Option[] = productData?.data ?? []

  const [createCoupon, { isLoading: isCreating }] = useCreateCouponMutation()
  const [updateCoupon, { isLoading: isUpdating }] = useUpdateCouponMutation()
  const isSaving = isCreating || isUpdating

  function set<K extends keyof CouponFormState>(field: K, value: CouponFormState[K]) {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const next = validateCoupon(form)
    setErrors(next)
    if (Object.keys(next).length) {
      toast.error("Please fix the highlighted fields.")
      return
    }
    try {
      const payload = toCouponPayload(form)
      if (isEdit) {
        await updateCoupon({ id: couponId as string, data: payload }).unwrap()
        toast.success("Coupon updated successfully")
      } else {
        await createCoupon(payload).unwrap()
        toast.success("Coupon created successfully")
      }
      router.push("/admin/marketing/coupons")
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not save the coupon."))
    }
  }

  function field(
    name: keyof CouponFormState,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
    hint?: string
  ) {
    const id = `coupon-${name}`
    return (
      <div>
        <label htmlFor={id} className={LABEL} style={{ fontSize: "12px" }}>{label}</label>
        <input
          id={id}
          value={form[name] as string}
          onChange={(e) => set(name, e.target.value as never)}
          aria-invalid={Boolean(errors[name])}
          className={INPUT}
          style={{ fontSize: "13px" }}
          {...props}
        />
        {errors[name] ? (
          <p role="alert" className="mt-1 text-destructive" style={{ fontSize: "11px" }}>{errors[name]}</p>
        ) : hint ? (
          <p className="mt-1 text-muted-foreground" style={{ fontSize: "11px" }}>{hint}</p>
        ) : null}
      </div>
    )
  }

  const percentage = form.discountType === "PERCENTAGE"

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <PageHeader
        title={isEdit ? "Edit Coupon" : "Create Coupon"}
        description={isEdit ? "Update this discount code" : "Add a new discount code"}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Coupons", href: "/admin/marketing/coupons" },
          { label: isEdit ? "Edit" : "New" },
        ]}
        actions={
          <>
            <Link
              href="/admin/marketing/coupons"
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-border/60 bg-white hover:bg-[var(--muted)] transition-colors text-muted-foreground"
              style={{ fontSize: "13px" }}
            >
              <X className="w-4 h-4" strokeWidth={1.5} /> Discard
            </Link>
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-white hover:opacity-90 transition-opacity disabled:opacity-60"
              style={{ backgroundColor: "var(--primary)", fontSize: "13px" }}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} /> : <Save className="w-4 h-4" strokeWidth={1.5} />}
              {isEdit ? "Save Changes" : "Create Coupon"}
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-5">
          <Panel title="Basic Information">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {field("code", "Coupon Code *", { placeholder: "SAVE20", maxLength: 40, style: { fontSize: "13px", textTransform: "uppercase" } }, "Customers type this. Must be unique.")}
                {field("title", "Title *", { placeholder: "Summer offer", maxLength: 120 }, "Shown in the website announcement bar.")}
              </div>
              <div>
                <label htmlFor="coupon-description" className={LABEL} style={{ fontSize: "12px" }}>Description</label>
                <textarea
                  id="coupon-description"
                  rows={3}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  maxLength={500}
                  className={INPUT + " resize-none"}
                  style={{ fontSize: "13px" }}
                />
              </div>
            </div>
          </Panel>

          <Panel title="Discount">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="coupon-type" className={LABEL} style={{ fontSize: "12px" }}>Discount Type *</label>
                <select
                  id="coupon-type"
                  value={form.discountType}
                  onChange={(e) => set("discountType", e.target.value as CouponFormState["discountType"])}
                  className={INPUT}
                  style={{ fontSize: "13px" }}
                >
                  <option value="PERCENTAGE">Percentage</option>
                  <option value="FIXED">Fixed Amount</option>
                </select>
              </div>
              {field("discountValue", percentage ? "Discount (%) *" : "Discount (৳) *", { type: "number", min: 0, max: percentage ? 100 : undefined, step: "0.01" })}
              {field("minPurchaseAmount", "Minimum Purchase (৳)", { type: "number", min: 0, step: "0.01", placeholder: "No minimum" }, "Checked against eligible items after product discounts.")}
              {field("maxDiscountAmount", "Maximum Discount (৳)", { type: "number", min: 0, step: "0.01", placeholder: "No maximum" })}
            </div>
            <label className="mt-4 flex items-center gap-2 text-foreground" style={{ fontSize: "13px" }}>
              <input type="checkbox" checked={form.freeShipping} onChange={(e) => set("freeShipping", e.target.checked)} />
              Also give free shipping
            </label>
          </Panel>

          <Panel title="Applies To">
            <p className="text-muted-foreground mb-4" style={{ fontSize: "12px" }}>
              Leave the “applicable” lists empty to cover the whole store. Exclusions always win.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <ScopePicker label="Applicable Products" hint="Only these products (plus the categories)." options={products} selected={form.applicableProductIds} onChange={(ids) => set("applicableProductIds", ids)} />
              <ScopePicker label="Applicable Categories" hint="Every product in these categories." options={categories} selected={form.applicableCategoryIds} onChange={(ids) => set("applicableCategoryIds", ids)} />
              <ScopePicker label="Excluded Products" hint="Never discounted." options={products} selected={form.excludedProductIds} onChange={(ids) => set("excludedProductIds", ids)} error={errors.excludedProductIds} />
              <ScopePicker label="Excluded Categories" hint="Never discounted." options={categories} selected={form.excludedCategoryIds} onChange={(ids) => set("excludedCategoryIds", ids)} error={errors.excludedCategoryIds} />
            </div>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Status">
            <label className="flex items-center justify-between cursor-pointer text-foreground" style={{ fontSize: "13px" }}>
              Active
              <input type="checkbox" className="w-4 h-4" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} />
            </label>
            <p className="text-muted-foreground mt-2" style={{ fontSize: "11px" }}>
              Active coupons inside their date range appear in the website topbar.
            </p>
          </Panel>
          <Panel title="Validity">
            <div className="space-y-4">
              {field("startsAt", "Start Date *", { type: "datetime-local" })}
              {field("expiresAt", "Expiration Date *", { type: "datetime-local" })}
            </div>
          </Panel>
          <Panel title="Usage Limits">
            <div className="space-y-4">
              {field("totalUsageLimit", "Total Uses", { type: "number", min: 1, step: 1, placeholder: "Unlimited" })}
              {field("perCustomerLimit", "Uses Per Customer", { type: "number", min: 1, step: 1, placeholder: "Unlimited" })}
            </div>
          </Panel>
        </div>
      </div>
    </form>
  )
}

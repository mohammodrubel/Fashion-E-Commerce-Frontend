"use client"

import { useParams } from "next/navigation"
import { CouponForm } from "@/components/admin/coupons/coupon-form"

export default function EditCouponPage() {
  const { id } = useParams<{ id: string }>()
  return <CouponForm couponId={id} />
}

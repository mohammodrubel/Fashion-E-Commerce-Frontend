"use client"

import { useState } from "react"
import { useDispatch } from "react-redux"
import { Check, Loader2, Tag, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { applyCoupon, removeCoupon } from "@/redux/fetchers/cart/cartSlice"
import { orderApi, type QuoteArgs } from "@/redux/fetchers/order/orderApi"
import { getErrorMessage } from "@/lib/get-error-message"
import type { Quote } from "@/lib/order"
import type { AppDispatch } from "@/redux/store"

/**
 * Coupon entry for cart and checkout. A code is stored only after the server
 * accepts it; the live quote then re-checks it whenever the cart changes.
 */
export function CouponForm({
  quoteArgs,
  appliedCode,
  coupon,
}: {
  quoteArgs: QuoteArgs
  appliedCode: string | null
  coupon: Quote["coupon"]
}) {
  const dispatch = useDispatch<AppDispatch>()
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)

  async function handleApply() {
    const next = code.trim().toUpperCase()
    if (!next) {
      setError("Enter a coupon code.")
      return
    }
    setChecking(true)
    setError(null)
    try {
      const request = dispatch(
        orderApi.endpoints.getCheckoutQuote.initiate(
          { ...quoteArgs, couponCode: next },
          { forceRefetch: true }
        )
      )
      const result = await request.unwrap()
      request.unsubscribe()
      const quote: Quote = result.data

      if (quote.coupon?.applied) {
        dispatch(applyCoupon(next))
        setCode("")
        toast.success(`Coupon ${next} applied`)
      } else {
        setError(quote.coupon?.message ?? "This coupon cannot be applied.")
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not check the coupon. Please try again."))
    } finally {
      setChecking(false)
    }
  }

  function handleRemove() {
    dispatch(removeCoupon())
    setError(null)
    toast.info("Coupon removed")
  }

  if (appliedCode) {
    const rejected = coupon?.code === appliedCode && !coupon.applied
    return (
      <div
        className={`flex items-start justify-between gap-3 border border-dashed p-3 ${
          rejected ? "border-destructive" : "border-emerald-600"
        }`}
      >
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-ui font-semibold text-foreground" style={{ fontSize: "12px" }}>
            {rejected ? (
              <Tag className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <Check className="h-3.5 w-3.5 text-emerald-700" strokeWidth={2} />
            )}
            {appliedCode}
          </p>
          <p
            role="status"
            className={`text-breadcrumb mt-1 ${rejected ? "text-destructive" : "text-emerald-700"}`}
          >
            {rejected ? coupon.message : "Coupon applied"}
          </p>
        </div>
        <button
          type="button"
          onClick={handleRemove}
          aria-label="Remove coupon"
          className="text-muted-foreground hover:text-destructive"
        >
          <X className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="flex gap-2">
        <Input
          value={code}
          onChange={(e) => {
            setCode(e.target.value)
            setError(null)
          }}
          onKeyDown={(e) => {
            // Inside the checkout form, Enter must not place the order.
            if (e.key === "Enter") {
              e.preventDefault()
              handleApply()
            }
          }}
          placeholder="Coupon code"
          aria-label="Coupon code"
          aria-invalid={Boolean(error)}
          maxLength={40}
          className="h-9 uppercase placeholder:normal-case"
        />
        <Button type="button" variant="outline" className="btn-label h-9" onClick={handleApply} disabled={checking}>
          {checking ? <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} /> : "Apply"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-breadcrumb mt-1.5 text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

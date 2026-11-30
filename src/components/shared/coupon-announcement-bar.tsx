"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { Check, ChevronLeft, ChevronRight, Copy, Tag } from "lucide-react"
import { toast } from "sonner"
import { useGetCouponAnnouncementsQuery } from "@/redux/fetchers/coupon/couponApi"
import {
  copyText,
  expiryText,
  liveAnnouncements,
  offerText,
  type CouponAnnouncement,
} from "@/lib/coupon"

const ROTATE_MS = 5000
const REFRESH_MS = 60000

/**
 * Site-wide promotional bar, mounted once in the root layout. `initial` is
 * fetched on the server so the bar is part of the first paint (no layout shift).
 */
export function CouponAnnouncementBar({ initial }: { initial: CouponAnnouncement[] }) {
  const pathname = usePathname()
  const hidden = pathname?.startsWith("/admin") ?? false

  const { data } = useGetCouponAnnouncementsQuery(undefined, {
    skip: hidden,
    pollingInterval: REFRESH_MS,
    skipPollingIfUnfocused: true,
    refetchOnFocus: true,
    refetchOnMountOrArgChange: 30,
  })
  const coupons: CouponAnnouncement[] = data ? (data.data ?? []) : initial

  // Expiry is applied only after mount so server and client markup match.
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const first = setTimeout(tick, 0)
    const timer = setInterval(tick, 15000)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [])

  const visible = now === null ? coupons : liveAnnouncements(coupons, now)

  const [step, setStep] = useState(0)
  const [paused, setPaused] = useState(false)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)

  useEffect(() => {
    if (paused || visible.length < 2) return
    const timer = setInterval(() => setStep((s) => s + 1), ROTATE_MS)
    return () => clearInterval(timer)
  }, [paused, visible.length])

  useEffect(() => {
    if (!copiedCode) return
    const timer = setTimeout(() => setCopiedCode(null), 2000)
    return () => clearTimeout(timer)
  }, [copiedCode])

  if (hidden || visible.length === 0) return null

  const index = ((step % visible.length) + visible.length) % visible.length
  const coupon = visible[index]
  const copied = copiedCode === coupon.code

  async function handleCopy() {
    if (await copyText(coupon.code)) {
      setCopiedCode(coupon.code)
      toast.success(`Code ${coupon.code} copied`)
    } else {
      toast.error(`Could not copy. Your code is ${coupon.code}`)
    }
  }

  return (
    <div
      role="region"
      aria-label="Promotional offers"
      className="flex h-10 w-full items-center gap-1 bg-primary px-2 text-primary-foreground sm:px-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {visible.length > 1 ? (
        <button
          type="button"
          onClick={() => setStep(index - 1)}
          aria-label="Previous offer"
          className="flex h-8 w-8 shrink-0 items-center justify-center opacity-70 hover:opacity-100"
        >
          <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>
      ) : (
        <span className="w-8 shrink-0" />
      )}

      <div
        key={coupon.code}
        className="animate-in fade-in slide-in-from-bottom-1 duration-500 motion-reduce:animate-none flex min-w-0 flex-1 items-center justify-center gap-2 font-ui"
        style={{ fontSize: "12px", letterSpacing: "0.02em" }}
      >
        <Tag className="hidden h-3.5 w-3.5 shrink-0 sm:block" strokeWidth={1.5} />
        <span className="min-w-0 truncate">
          <span className="hidden md:inline">{coupon.title}: </span>
          <strong className="font-semibold">{offerText(coupon)}</strong>
          <span className="hidden lg:inline opacity-70"> · {expiryText(coupon.expiresAt)}</span>
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy coupon code ${coupon.code}`}
          className="flex shrink-0 items-center gap-1.5 rounded border border-dashed border-primary-foreground/60 px-2 py-0.5 font-semibold tracking-wider transition-colors hover:bg-primary-foreground hover:text-primary"
          style={{ fontSize: "11px" }}
        >
          {coupon.code}
          {copied ? (
            <Check className="h-3 w-3" strokeWidth={2} />
          ) : (
            <Copy className="h-3 w-3" strokeWidth={1.5} />
          )}
          <span className="sr-only" aria-live="polite">
            {copied ? "Copied" : ""}
          </span>
        </button>
        {copied && <span className="hidden shrink-0 sm:inline">Copied!</span>}
      </div>

      {visible.length > 1 ? (
        <button
          type="button"
          onClick={() => setStep(index + 1)}
          aria-label="Next offer"
          className="flex h-8 w-8 shrink-0 items-center justify-center opacity-70 hover:opacity-100"
        >
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>
      ) : (
        <span className="w-8 shrink-0" />
      )}
    </div>
  )
}

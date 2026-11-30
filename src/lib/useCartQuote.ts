"use client"

import { useMemo } from "react"
import { useSelector } from "react-redux"
import { useGetCheckoutQuoteQuery, type QuoteArgs } from "@/redux/fetchers/order/orderApi"
import { toCartItems } from "@/lib/checkout"
import type { Quote } from "@/lib/order"
import type { RootState } from "@/redux/store"

/**
 * Server prices for the current cart. A new request is made whenever items,
 * quantities, the coupon or the delivery option change.
 */
export function useCartQuote(shippingMethodId?: string) {
  const lines = useSelector((state: RootState) => state.cart.product)
  const couponCode = useSelector((state: RootState) => state.cart.couponCode ?? null)
  const signedIn = useSelector((state: RootState) => Boolean(state.auth.token))

  const args: QuoteArgs = useMemo(
    () => ({
      items: toCartItems(lines),
      ...(couponCode ? { couponCode } : {}),
      ...(shippingMethodId ? { shippingMethodId } : {}),
      signedIn,
    }),
    [lines, couponCode, shippingMethodId, signedIn]
  )

  const query = useGetCheckoutQuoteQuery(args, {
    skip: lines.length === 0,
    refetchOnMountOrArgChange: true,
  })

  const quote: Quote | undefined = lines.length ? query.data?.data : undefined
  // currentData is empty while the numbers on screen belong to an older cart.
  const isStale = query.isFetching || query.currentData === undefined

  return { quote, args, couponCode, isStale, isError: query.isError, refetch: query.refetch }
}

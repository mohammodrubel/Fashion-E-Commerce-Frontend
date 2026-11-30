// Cart and stock rules, kept free of React so they can be tested.

/** The quantity a line ends up with after asking for `wanted` more units. */
export function addedQuantity(current: number, wanted: number, stock?: number) {
  const asked = current + wanted
  const quantity = stock === undefined ? asked : Math.max(Math.min(asked, stock), current)
  return { quantity, capped: quantity < asked }
}

// Recomputed from the lines, so the running total cannot drift from them.
export function cartTotal(lines: { price: number; quantity: number }[]): number {
  const paisa = lines.reduce((sum, line) => sum + Math.round(line.price * 100) * line.quantity, 0)
  return paisa / 100
}

/** Variant products are in stock when any active variant is. */
export function isInStock(product: {
  stockQuantity: number
  availableStock?: number
  variants?: { stock: number; isActive: boolean }[]
}): boolean {
  if (product.variants?.length) {
    return product.variants.some((v) => v.isActive && v.stock > 0)
  }
  return (product.availableStock ?? product.stockQuantity) > 0
}

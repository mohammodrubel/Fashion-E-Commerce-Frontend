import { cn } from "cn"

// A block-level span, so it is also valid inside <p> and headings.
function Skeleton({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="skeleton"
      className={cn("block animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  )
}

export { Skeleton }

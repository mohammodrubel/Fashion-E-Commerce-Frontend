"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Truck, Plus, Info, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose,
} from "@/components/ui/dialog"
import {
  useCreateShippingMethodMutation,
  useDeleteShippingMethodMutation,
  useGetAllShippingMethodsQuery,
  useUpdateShippingMethodMutation,
  type ShippingPayload,
} from "@/redux/fetchers/shipping/shippingApi"
import { getErrorMessage } from "@/lib/get-error-message"

interface ShippingMethod {
  id: string
  name: string
  zone: string
  price: string
  estimatedDays: string | null
  isActive: boolean
}

type Draft = { price?: string; estimatedDays?: string }

export default function ShippingPage() {
  const { data, isLoading, isError } = useGetAllShippingMethodsQuery(undefined, { refetchOnMountOrArgChange: true })
  const [createMethod, { isLoading: isCreating }] = useCreateShippingMethodMutation()
  const [updateMethod, { isLoading: isSaving }] = useUpdateShippingMethodMutation()
  const [deleteMethod] = useDeleteShippingMethodMutation()
  const methods: ShippingMethod[] = data?.data ?? []

  // Unsaved edits per method.
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})

  const [dialogOpen, setDialogOpen] = useState(false)
  const [newName, setNewName] = useState("")
  const [newZone, setNewZone] = useState("")
  const [newPrice, setNewPrice] = useState("")
  const [newDays, setNewDays] = useState("")

  async function update(id: string, changes: ShippingPayload, success: string) {
    try {
      await updateMethod({ id, data: changes }).unwrap()
      toast.success(success)
      return true
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not save the shipping method."))
      return false
    }
  }

  const edit = (id: string, change: Draft) =>
    setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], ...change } }))

  async function handleSave() {
    const entries = Object.entries(drafts)
    for (const [, draft] of entries) {
      if (draft.price !== undefined && !(draft.price.trim() !== "" && Number(draft.price) >= 0)) {
        toast.error("Enter a valid price.")
        return
      }
    }
    for (const [id, draft] of entries) {
      const saved = await update(
        id,
        {
          ...(draft.price !== undefined ? { price: Number(draft.price) } : {}),
          ...(draft.estimatedDays !== undefined ? { estimatedDays: draft.estimatedDays.trim() || null } : {}),
        },
        "Shipping configuration saved"
      )
      if (!saved) return
      setDrafts((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Remove this shipping method?")) return
    try {
      await deleteMethod(id).unwrap()
      toast.success("Shipping method removed")
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not remove the shipping method."))
    }
  }

  async function handleAddMethod() {
    if (newName.trim().length < 2 || newZone.trim().length < 2 || newPrice === "" || !(Number(newPrice) >= 0)) {
      toast.error("Name, zone and a valid price are required")
      return
    }
    try {
      await createMethod({
        name: newName.trim(),
        zone: newZone.trim(),
        price: Number(newPrice),
        estimatedDays: newDays.trim() || null,
      }).unwrap()
      toast.success("Shipping method added")
      setNewName(""); setNewZone(""); setNewPrice(""); setNewDays("")
      setDialogOpen(false)
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not add the shipping method."))
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">Shipping Methods</h2>
          <p className="text-sm text-muted-foreground">Configure shipping zones and rates for customer orders.</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus data-icon="inline-start" />
            Add Custom Method
          </Button>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Shipping Method</DialogTitle>
              <DialogDescription>Create a custom delivery option for a specific zone.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="new-method-name">Method Name</Label>
                <Input id="new-method-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Same-Day Delivery" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-method-zone">Zone</Label>
                <Input id="new-method-zone" value={newZone} onChange={(e) => setNewZone(e.target.value)} placeholder="e.g. Dhaka City" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="new-method-price">Price (BDT)</Label>
                  <Input id="new-method-price" type="number" min="0" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="0" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-method-days">Est. Delivery</Label>
                  <Input id="new-method-days" value={newDays} onChange={(e) => setNewDays(e.target.value)} placeholder="e.g. 2-3 days" />
                </div>
              </div>
            </div>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
              <Button onClick={handleAddMethod} disabled={isCreating}>
                {isCreating && <Loader2 className="size-4 animate-spin" />}
                Add Method
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-start gap-2.5 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-700">
        <Info className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
        <p>
          Customers choose an active method at checkout; the first one is preselected. Changes apply to new
          orders only. Checkout is blocked while no method is active.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Truck className="size-4" strokeWidth={1.5} /> Shipping Methods</CardTitle>
          <CardDescription>Toggle, edit price and delivery estimate per method</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Method</TableHead>
                  <TableHead>Zone</TableHead>
                  <TableHead>Price (BDT)</TableHead>
                  <TableHead>Est. Delivery</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead className="text-right">Remove</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && (
                  <TableRow>
                    <TableCell colSpan={6}><Skeleton className="h-4 w-full" /></TableCell>
                  </TableRow>
                )}
                {!isLoading && methods.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      {isError ? "Could not load shipping methods." : "No shipping methods yet. Add one to accept orders."}
                    </TableCell>
                  </TableRow>
                )}
                {methods.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Truck className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                        <span className="font-medium text-foreground">{m.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{m.zone}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <span className="text-muted-foreground">৳</span>
                        <Input
                          type="number"
                          min="0"
                          aria-label={`Price for ${m.name}`}
                          value={drafts[m.id]?.price ?? String(Number(m.price))}
                          onChange={(e) => edit(m.id, { price: e.target.value })}
                          className="w-24 text-center"
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <Input
                        aria-label={`Delivery estimate for ${m.name}`}
                        value={drafts[m.id]?.estimatedDays ?? m.estimatedDays ?? ""}
                        onChange={(e) => edit(m.id, { estimatedDays: e.target.value })}
                        className="w-28"
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={m.isActive}
                          disabled={isSaving}
                          onCheckedChange={(checked) =>
                            update(m.id, { isActive: checked }, checked ? "Method activated" : "Method deactivated")
                          }
                          aria-label={`Activate ${m.name}`}
                        />
                        <span className={m.isActive ? "text-xs font-medium text-emerald-600" : "text-xs font-medium text-muted-foreground"}>
                          {m.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(m.id)}>
                        Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="mt-4 flex justify-end">
            <Button onClick={handleSave} disabled={isSaving || Object.keys(drafts).length === 0}>
              {isSaving ? "Saving…" : "Save Shipping Config"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

"use client"

import { useState } from "react"
import { Search, X } from "lucide-react"

export interface Option {
  id: string
  name: string
}

/** Searchable multi-select used to include or exclude products and categories. */
export function ScopePicker({
  label,
  hint,
  options,
  selected,
  onChange,
  error,
}: {
  label: string
  hint: string
  options: Option[]
  selected: string[]
  onChange: (ids: string[]) => void
  error?: string
}) {
  const [search, setSearch] = useState("")
  const term = search.trim().toLowerCase()
  const matches = term ? options.filter((o) => o.name.toLowerCase().includes(term)) : options
  const nameOf = (id: string) => options.find((o) => o.id === id)?.name ?? "Removed item"

  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])

  return (
    <fieldset>
      <legend className="font-medium text-foreground mb-1" style={{ fontSize: "12px" }}>
        {label}
      </legend>
      <p className="text-muted-foreground mb-2" style={{ fontSize: "11px" }}>{hint}</p>

      {selected.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {selected.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => toggle(id)}
              className="flex items-center gap-1 rounded-full bg-[var(--accent)] px-2.5 py-1 text-foreground"
              style={{ fontSize: "11px" }}
              aria-label={`Remove ${nameOf(id)}`}
            >
              {nameOf(id)}
              <X className="h-3 w-3" strokeWidth={1.5} />
            </button>
          ))}
        </div>
      )}

      <div className="rounded-lg border border-border/60 bg-white">
        <div className="relative border-b border-border/60">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search…"
            aria-label={`Search ${label.toLowerCase()}`}
            className="w-full bg-transparent py-2 pl-9 pr-3 outline-none"
            style={{ fontSize: "12px" }}
          />
        </div>
        <div className="max-h-36 overflow-y-auto p-1">
          {matches.length === 0 ? (
            <p className="px-2 py-2 text-muted-foreground" style={{ fontSize: "12px" }}>Nothing found.</p>
          ) : (
            matches.map((option) => (
              <label
                key={option.id}
                className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 hover:bg-[var(--muted)]"
                style={{ fontSize: "12px" }}
              >
                <input type="checkbox" checked={selected.includes(option.id)} onChange={() => toggle(option.id)} />
                <span className="truncate text-foreground">{option.name}</span>
              </label>
            ))
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-1 text-destructive" style={{ fontSize: "11px" }}>{error}</p>
      )}
    </fieldset>
  )
}

"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { Sidebar } from "@/components/admin/sidebar"
import { Topbar } from "@/components/admin/topbar"
import { useRequireAuth } from "@/lib/useRequireAuth"
import { useAuthUser } from "@/redux/fetchers/auth/authSlice"

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const router = useRouter()
  const { ready } = useRequireAuth()
  const user = useAuthUser()
  const isAdmin = user?.role === "ADMIN"

  // A convenience only: the API checks the role on every admin request.
  useEffect(() => {
    if (ready && !isAdmin) router.replace("/")
  }, [ready, isAdmin, router])

  if (!ready || !isAdmin) {
    return (
      <div className="flex h-screen items-center justify-center bg-background" role="status">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="sr-only">Checking access</span>
      </div>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Topbar onMenuToggle={() => setSidebarOpen(true)} />
        <main className="admin-content flex-1 overflow-y-auto p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}

"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Trash2, AlertTriangle } from "lucide-react"

export function DeleteEmployeeButton({ employeeId, employeeName }: { employeeId: string; employeeName: string }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleDelete() {
    setLoading(true)
    const res = await fetch(`/api/employees/${employeeId}`, { method: "DELETE" })
    if (res.ok) {
      router.push("/dashboard/employees")
      router.refresh()
    } else {
      setLoading(false)
      setOpen(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 px-3 py-2 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
      >
        <Trash2 size={14} />
        Slett
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm mx-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} className="text-red-600" />
              </div>
              <div>
                <p className="font-semibold text-foreground">Slett konsulent</p>
                <p className="text-sm text-muted-foreground">Denne handlingen kan ikke angres</p>
              </div>
            </div>
            <p className="text-sm text-foreground mb-5">
              Er du sikker på at du vil slette <strong>{employeeName}</strong> og hele CV-en permanent?
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleDelete}
                disabled={loading}
                className="flex-1 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {loading ? "Sletter…" : "Ja, slett"}
              </button>
              <button
                onClick={() => setOpen(false)}
                className="flex-1 py-2 bg-muted text-sm font-medium rounded-lg hover:bg-border transition-colors"
              >
                Avbryt
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

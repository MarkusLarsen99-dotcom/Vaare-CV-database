"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { KeyRound, UserX, Copy, CheckCircle, AlertCircle } from "lucide-react"

interface Props {
  employeeId: string
  hasAccess: boolean
  employeeEmail: string | null
}

export function AccessButtons({ employeeId, hasAccess, employeeEmail }: Props) {
  const [loading, setLoading] = useState(false)
  const [credentials, setCredentials] = useState<{ email: string; password: string } | null>(null)
  const [error, setError] = useState("")
  const [copied, setCopied] = useState(false)
  const [showRevoke, setShowRevoke] = useState(false)
  const router = useRouter()

  async function grantAccess() {
    setLoading(true)
    setError("")
    const res = await fetch(`/api/employees/${employeeId}/access`, { method: "POST" })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) {
      setError(data.error ?? "Noe gikk galt")
    } else {
      setCredentials(data)
      router.refresh()
    }
  }

  async function revokeAccess() {
    setLoading(true)
    await fetch(`/api/employees/${employeeId}/access`, { method: "DELETE" })
    setLoading(false)
    setShowRevoke(false)
    router.refresh()
  }

  async function copyCredentials() {
    if (!credentials) return
    await navigator.clipboard.writeText(
      `E-post: ${credentials.email}\nPassord: ${credentials.password}`
    )
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (credentials) {
    return (
      <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
        <CheckCircle size={14} className="text-emerald-600 shrink-0" />
        <div className="text-xs">
          <p className="font-semibold text-emerald-800">Tilgang opprettet</p>
          <p className="text-emerald-700 font-mono">{credentials.password}</p>
        </div>
        <button
          onClick={copyCredentials}
          className="ml-1 p-1 hover:bg-emerald-100 rounded"
          title="Kopier"
        >
          {copied ? <CheckCircle size={14} className="text-emerald-600" /> : <Copy size={14} className="text-emerald-600" />}
        </button>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-xs text-red-700">
        <AlertCircle size={14} />
        {error}
      </div>
    )
  }

  if (hasAccess) {
    return showRevoke ? (
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">Fjerne tilgang?</span>
        <button
          onClick={revokeAccess}
          disabled={loading}
          className="px-3 py-1.5 bg-red-600 text-white text-xs font-medium rounded-lg hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "…" : "Ja, fjern"}
        </button>
        <button
          onClick={() => setShowRevoke(false)}
          className="px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          Avbryt
        </button>
      </div>
    ) : (
      <button
        onClick={() => setShowRevoke(true)}
        className="flex items-center gap-1.5 px-3 py-2 text-xs text-muted-foreground border border-border rounded-lg hover:text-foreground hover:border-foreground/30 transition-colors"
      >
        <UserX size={14} />
        Fjern tilgang
      </button>
    )
  }

  return (
    <button
      onClick={grantAccess}
      disabled={loading || !employeeEmail}
      title={!employeeEmail ? "Ansatt mangler e-post" : undefined}
      className="flex items-center gap-1.5 px-3 py-2 text-xs border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-40"
    >
      <KeyRound size={14} />
      {loading ? "Oppretter…" : "Gi CV-tilgang"}
    </button>
  )
}

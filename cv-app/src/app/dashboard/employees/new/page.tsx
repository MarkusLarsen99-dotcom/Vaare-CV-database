"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

export default function NewEmployeePage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const form = new FormData(e.currentTarget)
    const body = {
      name: form.get("name"),
      email: form.get("email") || undefined,
      title: form.get("title") || undefined,
      phone: form.get("phone") || undefined,
      bio: form.get("bio") || undefined,
    }

    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })

    setLoading(false)

    if (!res.ok) {
      const data = await res.json()
      setError(data.error ?? "Noe gikk galt")
      return
    }

    const { id } = await res.json()
    router.push(`/dashboard/employees/${id}`)
  }

  return (
    <div className="p-8 max-w-2xl">
      <Link href="/dashboard/employees" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft size={14} />
        Alle konsulenter
      </Link>

      <h1 className="text-2xl font-bold text-foreground mb-6">Ny konsulent</h1>

      <form onSubmit={handleSubmit} className="bg-card rounded-xl border border-border p-6 space-y-5">
        <Field label="Navn *" name="name" required placeholder="Ola Nordmann" />
        <Field label="E-post" name="email" type="email" placeholder="ola@vaare.pro" />
        <Field label="Tittel" name="title" placeholder="Senior konsulent" />
        <Field label="Telefon" name="phone" placeholder="+47 000 00 000" />

        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">Bio</label>
          <textarea
            name="bio"
            rows={4}
            placeholder="Kort beskrivelse…"
            className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
          />
        </div>

        {error && <p className="text-red-600 text-sm bg-red-50 px-4 py-2 rounded-lg">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={loading} className="px-5 py-2.5 bg-primary text-white text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50">
            {loading ? "Lagrer…" : "Lagre konsulent"}
          </button>
          <Link href="/dashboard/employees" className="px-5 py-2.5 text-sm font-medium text-foreground bg-muted rounded-lg hover:bg-border transition-colors">
            Avbryt
          </Link>
        </div>
      </form>
    </div>
  )
}

function Field({ label, name, type = "text", required, placeholder }: {
  label: string; name: string; type?: string; required?: boolean; placeholder?: string
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-foreground mb-1.5">{label}</label>
      <input
        type={type}
        name={name}
        required={required}
        placeholder={placeholder}
        className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary"
      />
    </div>
  )
}

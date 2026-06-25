"use client"

import { useState, useRef } from "react"
import Link from "next/link"
import { Search, Loader2, Star, ChevronRight, AlertCircle, Sparkles, Users } from "lucide-react"

interface Match {
  id: string
  navn: string
  matchScore: number
  relevanteFerdigheter: string[]
  nøkkelerfaring: string
  begrunnelse: string
}

interface Result {
  treff: Match[]
  oppsummering: string
  mangler?: string
}

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 80 ? "bg-emerald-100 text-emerald-700" :
    score >= 60 ? "bg-amber-100 text-amber-700" :
    "bg-red-100 text-red-700"
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${color}`}>
      <Star size={11} />
      {score}%
    </span>
  )
}

export default function AnbudPage() {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle")
  const [thinkingText, setThinkingText] = useState("")
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState("")
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (!query.trim() || status === "loading") return

    setStatus("loading")
    setThinkingText("")
    setResult(null)
    setError("")

    try {
      const res = await fetch("/api/anbud", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      })

      if (!res.ok || !res.body) throw new Error("Serverfeil")

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split("\n\n")
        buffer = lines.pop() ?? ""

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue
          const event = JSON.parse(line.slice(6))

          if (event.type === "text") {
            setThinkingText(t => t + event.text)
          } else if (event.type === "result") {
            setResult(event.data as Result)
          } else if (event.type === "done") {
            setStatus("done")
          } else if (event.type === "error") {
            throw new Error(event.message)
          }
        }
      }
    } catch (e) {
      setError(String(e))
      setStatus("error")
    }
  }

  const exampleQueries = [
    "Prosjektleder med erfaring fra offentlig sektor og digitaliseringsprosjekter",
    "Senior backend-utvikler med Python og skyerfaring (AWS/Azure)",
    "Rådgiver med prosessforbedring og Lean/Agile-kompetanse",
  ]

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Users size={22} />
          Finn konsulenter til anbud
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Beskriv kundens behov i fritekst — AI-en matcher mot hele konsulentporteføljen
        </p>
      </div>

      {/* Search form */}
      <form onSubmit={handleSearch} className="mb-6">
        <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
          <label className="block text-sm font-medium text-foreground mb-2">
            Hva trenger kunden?
          </label>
          <textarea
            ref={textareaRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            rows={4}
            placeholder="F.eks: Vi trenger en senior prosjektleder med erfaring fra IT-prosjekter i offentlig sektor, gjerne med SAP-kunnskap og PMP-sertifisering…"
            className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none leading-relaxed"
          />

          {/* Eksempelspørsmål */}
          {!query && (
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="text-xs text-muted-foreground self-center">Eksempler:</span>
              {exampleQueries.map((ex, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setQuery(ex)}
                  className="text-xs px-3 py-1.5 bg-muted hover:bg-border rounded-full transition-colors text-muted-foreground hover:text-foreground text-left"
                >
                  {ex.slice(0, 50)}…
                </button>
              ))}
            </div>
          )}

          <div className="flex justify-end mt-3">
            <button
              type="submit"
              disabled={!query.trim() || status === "loading"}
              className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl hover:opacity-90 disabled:opacity-40 transition-opacity"
            >
              {status === "loading"
                ? <><Loader2 size={16} className="animate-spin" />Analyserer…</>
                : <><Search size={16} />Finn konsulenter</>
              }
            </button>
          </div>
        </div>
      </form>

      {/* Loading / thinking */}
      {status === "loading" && (
        <div className="bg-card border border-border rounded-2xl p-5 mb-6">
          <div className="flex items-center gap-2 mb-3 text-sm text-muted-foreground">
            <Sparkles size={15} className="text-primary animate-pulse" />
            <span>Claude analyserer CVer mot kundens behov…</span>
          </div>
          {thinkingText && (
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{thinkingText}</p>
          )}
        </div>
      )}

      {/* Error */}
      {status === "error" && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700 mb-6">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {/* Results */}
      {result && status === "done" && (
        <div className="space-y-5">
          {/* Summary */}
          <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4">
            <p className="text-sm text-foreground leading-relaxed">{result.oppsummering}</p>
            {result.mangler && (
              <p className="mt-2 text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
                <strong>Kompetansegap:</strong> {result.mangler}
              </p>
            )}
          </div>

          {/* Consultant cards */}
          <div className="space-y-3">
            {(result.treff ?? []).map((match, i) => (
              <div key={match.id} className="bg-card border border-border rounded-2xl p-5 hover:shadow-sm transition-shadow">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-white font-semibold text-sm shrink-0">
                      {i + 1}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{match.navn}</p>
                      <p className="text-xs text-muted-foreground">{match.nøkkelerfaring}</p>
                    </div>
                  </div>
                  <ScoreBadge score={match.matchScore} />
                </div>

                {/* Relevant skills */}
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {match.relevanteFerdigheter.map(skill => (
                    <span key={skill} className="px-2.5 py-0.5 bg-primary/10 text-primary text-xs rounded-full font-medium">
                      {skill}
                    </span>
                  ))}
                </div>

                {/* Explanation */}
                <p className="text-sm text-muted-foreground leading-relaxed mb-3">{match.begrunnelse}</p>

                <Link
                  href={`/dashboard/employees/${match.id}`}
                  className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline font-medium"
                >
                  Se full CV <ChevronRight size={14} />
                </Link>
              </div>
            ))}
          </div>

          {/* New search */}
          <button
            onClick={() => { setStatus("idle"); setResult(null); setThinkingText(""); setQuery("") }}
            className="text-sm text-muted-foreground hover:text-foreground underline"
          >
            Nytt søk
          </button>
        </div>
      )}
    </div>
  )
}

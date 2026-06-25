"use client"

import { useState, useRef } from "react"
import Link from "next/link"
import { Upload, FileJson, CheckCircle, AlertCircle, ArrowLeft, Search, User, Loader2 } from "lucide-react"

type UploadStatus = "idle" | "uploading" | "success" | "error"
type SearchStatus = "idle" | "searching" | "done" | "error"

interface FlowcaseCv {
  name?: string
  navn?: string
  title?: string
  titles?: { no?: string; int?: string }
  email?: string
  user_id?: string
  bruker_id?: string
  id?: string
  _id?: string
  [key: string]: unknown
}

interface FlowcaseResult {
  cv?: FlowcaseCv
  [key: string]: unknown
}

function getCvName(r: FlowcaseResult): string {
  return r.cv?.name ?? r.cv?.navn ?? "Ukjent navn"
}
function getCvTitle(r: FlowcaseResult): string {
  return r.cv?.title ?? r.cv?.titles?.no ?? ""
}
function getCvUserId(r: FlowcaseResult): string | undefined {
  return r.cv?.user_id ?? r.cv?.bruker_id
}
function getCvId(r: FlowcaseResult): string | undefined {
  return r.cv?.id ?? r.cv?._id
}

export default function ImportPage() {
  const [tab, setTab] = useState<"file" | "api">("file")

  // --- File upload state ---
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>("idle")
  const [uploadMessage, setUploadMessage] = useState("")
  const [uploadEmployeeId, setUploadEmployeeId] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // --- Flowcase API state ---
  const [searchQuery, setSearchQuery] = useState("")
  const [searchStatus, setSearchStatus] = useState<SearchStatus>("idle")
  const [searchError, setSearchError] = useState("")
  const [searchResults, setSearchResults] = useState<FlowcaseResult[]>([])
  const [rawResponse, setRawResponse] = useState<unknown>(null)
  const [importingId, setImportingId] = useState<string | null>(null)
  const [importedIds, setImportedIds] = useState<Record<string, string>>({})
  const [importError, setImportError] = useState<string | null>(null)

  // ---- File upload handlers ----
  async function handleFile(file: File) {
    if (!file.name.endsWith(".json")) {
      setUploadStatus("error")
      setUploadMessage("Kun JSON-filer støttes")
      return
    }
    setUploadStatus("uploading")
    const form = new FormData()
    form.append("file", file)
    const res = await fetch("/api/import", { method: "POST", body: form })
    const data = await res.json()
    if (!res.ok) {
      setUploadStatus("error")
      setUploadMessage(data.error ?? "Import feilet")
    } else {
      setUploadStatus("success")
      setUploadMessage(`${data.name} ble importert!`)
      setUploadEmployeeId(data.id)
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  // ---- Flowcase search ----
  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (!searchQuery.trim()) return
    setSearchStatus("searching")
    setSearchError("")
    setSearchResults([])
    setRawResponse(null)

    const res = await fetch(`/api/flowcase/search?q=${encodeURIComponent(searchQuery)}`)
    const data = await res.json()

    if (!res.ok) {
      setSearchStatus("error")
      setSearchError(data.error ?? "Søket feilet")
      return
    }

    setRawResponse(data)

    // Try to extract a list from the response
    const list: FlowcaseResult[] =
      Array.isArray(data) ? data :
      Array.isArray(data.cvs) ? data.cvs :
      Array.isArray(data.results) ? data.results :
      []

    setSearchResults(list)
    setSearchStatus("done")
  }

  // ---- Flowcase CV import ----
  async function handleFlowcaseImport(result: FlowcaseResult) {
    const userId = getCvUserId(result)
    const cvId = getCvId(result)
    const key = `${userId}-${cvId}`
    setImportingId(key)

    const res = await fetch("/api/flowcase/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, cvId }),
    })
    const text = await res.text()
    const data = text ? JSON.parse(text) : {}
    setImportingId(null)

    if (res.ok) {
      setImportError(null)
      setImportedIds((prev) => ({ ...prev, [key]: data.id }))
    } else {
      setImportError(
        `${data.error ?? "Import feilet"} (HTTP ${res.status})` +
        (data.details ? `\n${data.details}` : "")
      )
    }
  }

  return (
    <div className="p-8 max-w-3xl">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] mb-6"
      >
        <ArrowLeft size={14} />
        Oversikt
      </Link>

      <h1 className="text-2xl font-bold text-[var(--foreground)] mb-6">Importer CV</h1>

      {/* Tabs */}
      <div className="flex gap-1 bg-[var(--muted)] p-1 rounded-xl mb-8 w-fit">
        <TabButton active={tab === "file"} onClick={() => setTab("file")} icon={<FileJson size={15} />}>
          Last opp JSON-fil
        </TabButton>
        <TabButton active={tab === "api"} onClick={() => setTab("api")} icon={<Search size={15} />}>
          Søk i Flowcase API
        </TabButton>
      </div>

      {/* ---- FILE UPLOAD TAB ---- */}
      {tab === "file" && (
        <div>
          {uploadStatus !== "success" && (
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileRef.current?.click()}
              className={`
                border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all
                ${dragOver
                  ? "border-[var(--primary)] bg-[var(--primary)]/5"
                  : "border-[var(--border)] hover:border-[var(--primary)]/50 hover:bg-[var(--muted)]"
                }
              `}
            >
              <input ref={fileRef} type="file" accept=".json" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }} className="hidden" />
              {uploadStatus === "uploading" ? (
                <div className="flex flex-col items-center gap-3">
                  <Loader2 size={36} className="text-[var(--primary)] animate-spin" />
                  <p className="text-sm text-[var(--muted-foreground)]">Importerer…</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-[var(--primary)]/10 flex items-center justify-center">
                    <FileJson size={28} className="text-[var(--primary)]" />
                  </div>
                  <div>
                    <p className="font-semibold text-[var(--foreground)]">Dra og slipp JSON-fil hit</p>
                    <p className="text-sm text-[var(--muted-foreground)] mt-1">eller klikk for å velge fil</p>
                  </div>
                  <p className="text-xs text-[var(--muted-foreground)] bg-[var(--muted)] px-3 py-1 rounded-full">.json — Flowcase eksport</p>
                </div>
              )}
              {uploadStatus === "error" && (
                <div className="mt-4 flex items-center gap-2 text-red-600 bg-red-50 px-4 py-2 rounded-lg text-sm justify-center">
                  <AlertCircle size={16} />{uploadMessage}
                </div>
              )}
            </div>
          )}

          {uploadStatus === "success" && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-8 text-center">
              <CheckCircle size={40} className="text-emerald-500 mx-auto mb-3" />
              <p className="font-semibold text-emerald-800 text-lg">{uploadMessage}</p>
              <div className="flex gap-3 justify-center mt-6">
                <Link href={`/dashboard/employees/${uploadEmployeeId}`} className="px-5 py-2.5 bg-[var(--primary)] text-white text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity">
                  Vis konsulent
                </Link>
                <button onClick={() => { setUploadStatus("idle"); setUploadMessage(""); setUploadEmployeeId(null); if (fileRef.current) fileRef.current.value = "" }}
                  className="px-5 py-2.5 text-sm font-medium text-[var(--foreground)] bg-[var(--muted)] rounded-lg hover:bg-[var(--border)] transition-colors">
                  Importer en til
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---- FLOWCASE API TAB ---- */}
      {tab === "api" && (
        <div>
          <form onSubmit={handleSearch} className="flex gap-3 mb-6">
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Søk på kompetanse, navn eller teknologi…"
              className="flex-1 px-4 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--card)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
            <button
              type="submit"
              disabled={searchStatus === "searching" || !searchQuery.trim()}
              className="flex items-center gap-2 px-5 py-2.5 bg-[var(--primary)] text-white text-sm font-semibold rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {searchStatus === "searching" ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
              Søk
            </button>
          </form>

          {/* Search error */}
          {searchStatus === "error" && (
            <div className="flex items-center gap-2 text-red-600 bg-red-50 border border-red-200 px-4 py-3 rounded-xl text-sm mb-6">
              <AlertCircle size={16} />{searchError}
            </div>
          )}

          {/* Import error */}
          {importError && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-4">
              <p className="text-sm font-semibold text-red-700 mb-1">Import feilet</p>
              <pre className="text-xs text-red-600 whitespace-pre-wrap break-all">{importError}</pre>
              <button onClick={() => setImportError(null)} className="text-xs text-red-500 underline mt-2">Lukk</button>
            </div>
          )}

          {/* Results list */}
          {searchStatus === "done" && (
            <div className="space-y-4">
              <p className="text-sm text-[var(--muted-foreground)]">
                {searchResults.length > 0
                  ? `${searchResults.length} treff for «${searchQuery}»`
                  : `Ingen treff for «${searchQuery}»`}
              </p>

              {searchResults.length > 0 && (
                <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] divide-y divide-[var(--border)]">
                  {searchResults.map((result, i) => {
                    const name = getCvName(result)
                    const title = getCvTitle(result)
                    const userId = getCvUserId(result)
                    const cvId = getCvId(result)
                    const key = `${userId}-${cvId}`
                    const isImporting = importingId === key
                    const importedEmployeeId = importedIds[key]

                    return (
                      <div key={i} className="flex items-center justify-between px-5 py-4 gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-[var(--primary)]/10 flex items-center justify-center shrink-0">
                            <User size={16} className="text-[var(--primary)]" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-sm text-[var(--foreground)] truncate">{name}</p>
                            {title && <p className="text-xs text-[var(--muted-foreground)] truncate">{title}</p>}
                            <p className="text-xs text-muted-foreground/60 mt-0.5 font-mono truncate">
                              {userId?.slice(0, 12)}… / {cvId?.slice(0, 12)}…
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {importedEmployeeId ? (
                            <Link
                              href={`/dashboard/employees/${importedEmployeeId}`}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-[var(--liv)]/10 text-emerald-700 text-xs font-semibold rounded-lg"
                            >
                              <CheckCircle size={13} />
                              Vis
                            </Link>
                          ) : (
                            <button
                              onClick={() => handleFlowcaseImport(result)}
                              disabled={isImporting}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-[var(--primary)] text-white text-xs font-semibold rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
                            >
                              {isImporting ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                              Importer
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Raw response */}
              <details className="mt-4">
                <summary className="text-xs text-[var(--muted-foreground)] cursor-pointer hover:text-[var(--foreground)] select-none">
                  Vis rå API-respons
                </summary>
                <pre className="mt-2 p-4 bg-[var(--foreground)]/5 rounded-xl text-xs overflow-auto max-h-80 text-[var(--foreground)]">
                  {JSON.stringify(rawResponse, null, 2)}
                </pre>
              </details>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function TabButton({
  active, onClick, icon, children,
}: {
  active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
        active
          ? "bg-[var(--card)] text-[var(--foreground)] shadow-sm"
          : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
      }`}
    >
      {icon}{children}
    </button>
  )
}

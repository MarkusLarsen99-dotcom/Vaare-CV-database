"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { useParams, notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Send, Bot, User, CheckCircle, Loader2, Sparkles } from "lucide-react"

interface Message {
  role: "user" | "assistant"
  content: string
  toolSaves?: { tool: string; result: string }[]
}

export default function ChatPage() {
  const params = useParams<{ id: string }>()
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hei! Jeg er din CV-assistent. Fortell meg hva du vil oppdatere på CVen din — ny jobb, prosjekter, kurs, eller annet. Jeg stiller spørsmål for å sikre at alt blir riktig lagret. 😊",
    },
  ])
  const [input, setInput] = useState("")
  const [isStreaming, setIsStreaming] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const sendMessage = useCallback(async () => {
    const text = input.trim()
    if (!text || isStreaming) return

    setInput("")
    if (textareaRef.current) textareaRef.current.style.height = "auto"

    const userMsg: Message = { role: "user", content: text }
    const updatedMessages = [...messages, userMsg]
    setMessages(updatedMessages)
    setIsStreaming(true)

    // Build API message history (skip first greeting)
    const apiMessages = updatedMessages.slice(1).map(m => ({
      role: m.role,
      content: m.content,
    }))

    // Add empty assistant message for streaming
    setMessages(prev => [...prev, { role: "assistant", content: "", toolSaves: [] }])

    try {
      const res = await fetch(`/api/employees/${params.id}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
      })

      if (!res.ok || !res.body) throw new Error("Feil fra server")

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
          const json = line.slice(6)
          if (!json) continue

          const event = JSON.parse(json)

          if (event.type === "delta") {
            setMessages(prev => {
              const next = [...prev]
              const last = next[next.length - 1]
              if (last.role === "assistant") {
                next[next.length - 1] = { ...last, content: last.content + event.text }
              }
              return next
            })
          }

          if (event.type === "tool_done") {
            setMessages(prev => {
              const next = [...prev]
              const last = next[next.length - 1]
              if (last.role === "assistant") {
                next[next.length - 1] = {
                  ...last,
                  toolSaves: [...(last.toolSaves ?? []), { tool: event.tool, result: event.result }],
                }
              }
              return next
            })
          }
        }
      }
    } catch (e) {
      setMessages(prev => {
        const next = [...prev]
        const last = next[next.length - 1]
        if (last.role === "assistant" && last.content === "") {
          next[next.length - 1] = { ...last, content: "Beklager, noe gikk galt. Prøv igjen." }
        }
        return next
      })
    } finally {
      setIsStreaming(false)
    }
  }, [input, isStreaming, messages, params.id])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
    e.target.style.height = "auto"
    e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`
  }

  const toolLabel: Record<string, string> = {
    lagre_erfaring: "Arbeidserfaring lagret",
    lagre_prosjekt: "Prosjekt lagret",
    lagre_ferdigheter: "Ferdigheter lagret",
    lagre_utdanning: "Utdanning lagret",
    lagre_sertifisering: "Sertifisering lagret",
    oppdater_grunninfo: "Grunninfo oppdatert",
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="shrink-0 bg-card border-b border-border px-6 py-4 flex items-center gap-4">
        <Link
          href={`/dashboard/employees/${params.id}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={14} />
          Tilbake til CV
        </Link>
        <div className="flex items-center gap-2 ml-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Sparkles size={16} className="text-white" />
          </div>
          <div>
            <p className="font-semibold text-sm text-foreground">CV-assistent</p>
            <p className="text-xs text-muted-foreground">Oppdater CVen din i fritekst</p>
          </div>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        <div className="max-w-2xl mx-auto space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
              {/* Avatar */}
              <div
                className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white ${
                  msg.role === "assistant" ? "bg-primary" : "bg-muted-foreground"
                }`}
              >
                {msg.role === "assistant" ? <Bot size={16} /> : <User size={16} />}
              </div>

              {/* Bubble */}
              <div className={`max-w-[78%] space-y-2 ${msg.role === "user" ? "items-end" : "items-start"} flex flex-col`}>
                <div
                  className={`px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === "user"
                      ? "bg-primary text-white rounded-tr-sm"
                      : "bg-card border border-border text-foreground rounded-tl-sm"
                  }`}
                >
                  {msg.content || (
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <Loader2 size={13} className="animate-spin" />
                      Tenker…
                    </span>
                  )}
                </div>

                {/* Saved items */}
                {(msg.toolSaves ?? []).length > 0 && (
                  <div className="space-y-1">
                    {(msg.toolSaves ?? []).map((save, j) => (
                      <div
                        key={j}
                        className="flex items-center gap-2 px-3 py-1.5 bg-(--liv)/10 text-emerald-700 rounded-lg text-xs"
                      >
                        <CheckCircle size={13} />
                        <span>{toolLabel[save.tool] ?? save.tool}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div className="shrink-0 bg-card border-t border-border px-4 py-4">
        <div className="max-w-2xl mx-auto flex gap-3 items-end">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="Skriv hva du vil oppdatere på CVen… (Enter for å sende)"
            rows={1}
            disabled={isStreaming}
            className="flex-1 px-4 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none disabled:opacity-50 leading-relaxed"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isStreaming}
            className="shrink-0 w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center hover:opacity-90 disabled:opacity-40 transition-opacity"
          >
            {isStreaming ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </div>
        <p className="max-w-2xl mx-auto mt-2 text-xs text-muted-foreground text-center">
          Shift+Enter for ny linje · Assistenten lagrer informasjon direkte i databasen
        </p>
      </div>
    </div>
  )
}

import { NextRequest } from "next/server"
import { connection } from "next/server"
import Anthropic from "@anthropic-ai/sdk"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })

function buildCvContext(employees: {
  id: string
  name: string
  title: string | null
  bio: string | null
  skills: { name: string; category: string | null }[]
  experiences: { company: string; title: string | null; yearFrom: number | null; yearTo: number | null; description: string | null }[]
  projects: { name: string; customer: string | null; role: string | null; yearFrom: number | null; yearTo: number | null; skills: string | null; description: string | null }[]
  educations: { school: string; degree: string | null; field: string | null }[]
  certifications: { name: string; issuer: string | null }[]
  languages: { name: string; level: string | null }[]
}[]): string {
  return employees.map(e => {
    const skills = e.skills.map(s => s.category ? `${s.name} (${s.category})` : s.name).join(", ") || "–"
    const exps = e.experiences.map(x =>
      `  - ${x.company}${x.title ? `, ${x.title}` : ""} ${x.yearFrom ?? ""}–${x.yearTo ?? "nå"}${x.description ? `: ${x.description.slice(0, 100)}` : ""}`
    ).join("\n") || "  –"
    const projs = e.projects.map(p => {
      const projSkills = p.skills ? ` [${(JSON.parse(p.skills) as string[]).join(", ")}]` : ""
      return `  - ${p.name}${p.customer ? ` (${p.customer})` : ""}${p.role ? `, ${p.role}` : ""}${projSkills} ${p.yearFrom ?? ""}–${p.yearTo ?? "nå"}`
    }).join("\n") || "  –"
    const edus = e.educations.map(ed => `  - ${ed.school}${ed.degree ? `, ${ed.degree}` : ""}${ed.field ? ` – ${ed.field}` : ""}`).join("\n") || "  –"
    const certs = e.certifications.map(c => `  - ${c.name}${c.issuer ? ` (${c.issuer})` : ""}`).join("\n") || "  –"
    const langs = e.languages.map(l => `${l.name}${l.level ? ` (${l.level})` : ""}`).join(", ") || "–"

    return `### ${e.name} [ID: ${e.id}]
Tittel: ${e.title ?? "–"} | Bio: ${e.bio ?? "–"}
Ferdigheter: ${skills}
Erfaring:\n${exps}
Prosjekter:\n${projs}
Utdanning:\n${edus}
Sertifiseringer:\n${certs}
Spr: ${langs}`
  }).join("\n\n---\n\n")
}

// Rene ASCII-feltnavn for robusthet
const matchTool: Anthropic.Tool = {
  name: "show_matches",
  description: "Return ranked consultants matching the customer need",
  input_schema: {
    type: "object" as const,
    properties: {
      matches: {
        type: "array",
        description: "Ranked list, best match first",
        items: {
          type: "object",
          properties: {
            id:              { type: "string", description: "Consultant ID" },
            name:            { type: "string", description: "Consultant name" },
            score:           { type: "number", description: "Match score 0–100" },
            relevantSkills:  { type: "array", items: { type: "string" }, description: "Skills that match the need" },
            keyExperience:   { type: "string", description: "One-line summary of most relevant experience" },
            reason:          { type: "string", description: "Why this consultant fits, 2–3 sentences in Norwegian" },
          },
          required: ["id", "name", "score", "relevantSkills", "keyExperience", "reason"],
        },
      },
      summary:  { type: "string", description: "Short summary of the search result in Norwegian" },
      gaps:     { type: "string", description: "Skills the customer needs but the portfolio lacks. Empty string if fully covered." },
    },
    required: ["matches", "summary"],
  },
}

export async function POST(request: NextRequest) {
  await connection()

  const session = await auth()
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 })

  const { query } = await request.json() as { query: string }
  if (!query?.trim()) return Response.json({ error: "Mangler søkebeskrivelse" }, { status: 400 })

  const employees = await prisma.employee.findMany({
    include: {
      skills: true, experiences: true, projects: true,
      educations: true, certifications: true, languages: true,
    },
  })

  if (employees.length === 0) {
    return Response.json({ error: "Ingen konsulenter i databasen" }, { status: 400 })
  }

  const cvContext = buildCvContext(employees)
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: unknown) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))

      try {
        const msgStream = client.messages.stream({
          model: "claude-opus-4-8",
          max_tokens: 4096,
          tools: [matchTool],
          tool_choice: { type: "tool", name: "show_matches" },
          system: `Du er en strategisk rådgiver som hjelper Vaare med å finne riktige konsulenter til anbudsprosesser.
Analyser konsulentporteføljen og ranger de best egnede mot kundens behov.
Vær konkret, bruk fakta fra CVene. Skriv all tekst på norsk.`,
          messages: [{
            role: "user",
            content: `## Tilgjengelige konsulenter\n\n${cvContext}\n\n---\n\n## Kundens behov\n\n${query}`,
          }],
        })

        for await (const event of msgStream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            send({ type: "text", text: event.delta.text })
          }
        }

        const final = await msgStream.finalMessage()

        for (const block of final.content) {
          if (block.type === "tool_use" && block.name === "show_matches") {
            const input = block.input as Record<string, unknown>
            // Normalize: støtter både snake_case og norske feltnavn som Claude kan returnere
            send({
              type: "result",
              data: {
                treff: ((input.matches ?? []) as unknown[]).map((raw: unknown) => {
                  const m = raw as Record<string, unknown>
                  return {
                    id:                   m.id,
                    navn:                 m.name ?? m.navn,
                    matchScore:           m.score ?? m.matchScore,
                    relevanteFerdigheter: (m.relevantSkills ?? m.relevanteFerdigheter ?? []) as string[],
                    nøkkelerfaring:       String(m.keyExperience ?? m.nøkkelerfaring ?? ""),
                    begrunnelse:          String(m.reason ?? m.begrunnelse ?? ""),
                  }
                }),
                oppsummering: input.summary ?? input.oppsummering ?? "",
                mangler:      input.gaps ?? input.mangler ?? "",
              },
            })
          }
        }

        send({ type: "done" })
      } catch (e) {
        send({ type: "error", message: String(e) })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" },
  })
}

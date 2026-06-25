import { NextRequest } from "next/server"
import { connection } from "next/server"
import Anthropic from "@anthropic-ai/sdk"
import { auth, canEdit } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })

const tools: Anthropic.Tool[] = [
  // ── Legg til ──────────────────────────────────────
  {
    name: "lagre_erfaring",
    description: "Lagrer ny arbeidserfaring.",
    input_schema: {
      type: "object" as const,
      properties: {
        company: { type: "string" }, title: { type: "string" },
        description: { type: "string" },
        yearFrom: { type: "number" }, yearTo: { type: "number" },
        monthFrom: { type: "number" }, monthTo: { type: "number" },
      },
      required: ["company"],
    },
  },
  {
    name: "lagre_prosjekt",
    description: "Lagrer nytt konsulentprosjekt.",
    input_schema: {
      type: "object" as const,
      properties: {
        name: { type: "string" }, customer: { type: "string" },
        description: { type: "string" }, role: { type: "string" },
        yearFrom: { type: "number" }, yearTo: { type: "number" },
        monthFrom: { type: "number" }, monthTo: { type: "number" },
        skills: { type: "array", items: { type: "string" } },
      },
      required: ["name"],
    },
  },
  {
    name: "lagre_ferdigheter",
    description: "Legger til ferdigheter.",
    input_schema: {
      type: "object" as const,
      properties: {
        skills: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              category: { type: "string" },
            },
            required: ["name"],
          },
        },
      },
      required: ["skills"],
    },
  },
  {
    name: "lagre_utdanning",
    description: "Lagrer utdanning.",
    input_schema: {
      type: "object" as const,
      properties: {
        school: { type: "string" }, degree: { type: "string" },
        field: { type: "string" },
        yearFrom: { type: "number" }, yearTo: { type: "number" },
      },
      required: ["school"],
    },
  },
  {
    name: "lagre_sertifisering",
    description: "Lagrer sertifisering.",
    input_schema: {
      type: "object" as const,
      properties: {
        name: { type: "string" }, issuer: { type: "string" },
        year: { type: "number" },
      },
      required: ["name"],
    },
  },
  {
    name: "oppdater_grunninfo",
    description: "Oppdaterer tittel, telefon eller bio.",
    input_schema: {
      type: "object" as const,
      properties: {
        title: { type: "string" },
        phone: { type: "string" },
        bio: { type: "string" },
      },
      required: [],
    },
  },
  // ── Oppdater ──────────────────────────────────────
  {
    name: "oppdater_erfaring",
    description: "Oppdaterer en eksisterende arbeidserfaring. Bruk ID-et fra CV-oversikten.",
    input_schema: {
      type: "object" as const,
      properties: {
        id: { type: "string", description: "ID på erfaringen som skal oppdateres" },
        company: { type: "string" }, title: { type: "string" },
        description: { type: "string" },
        yearFrom: { type: "number" }, yearTo: { type: "number" },
        monthFrom: { type: "number" }, monthTo: { type: "number" },
      },
      required: ["id"],
    },
  },
  {
    name: "oppdater_prosjekt",
    description: "Oppdaterer et eksisterende prosjekt. Bruk ID-et fra CV-oversikten.",
    input_schema: {
      type: "object" as const,
      properties: {
        id: { type: "string", description: "ID på prosjektet som skal oppdateres" },
        name: { type: "string" }, customer: { type: "string" },
        description: { type: "string" }, role: { type: "string" },
        yearFrom: { type: "number" }, yearTo: { type: "number" },
        monthFrom: { type: "number" }, monthTo: { type: "number" },
        skills: { type: "array", items: { type: "string" } },
      },
      required: ["id"],
    },
  },
  // ── Slett ─────────────────────────────────────────
  {
    name: "slett_erfaring",
    description: "Sletter en arbeidserfaring permanent.",
    input_schema: {
      type: "object" as const,
      properties: { id: { type: "string", description: "ID på erfaringen som skal slettes" } },
      required: ["id"],
    },
  },
  {
    name: "slett_prosjekt",
    description: "Sletter et prosjekt permanent.",
    input_schema: {
      type: "object" as const,
      properties: { id: { type: "string", description: "ID på prosjektet som skal slettes" } },
      required: ["id"],
    },
  },
  {
    name: "slett_ferdighet",
    description: "Sletter en ferdighet.",
    input_schema: {
      type: "object" as const,
      properties: { id: { type: "string", description: "ID på ferdigheten som skal slettes" } },
      required: ["id"],
    },
  },
  {
    name: "slett_utdanning",
    description: "Sletter utdanning.",
    input_schema: {
      type: "object" as const,
      properties: { id: { type: "string", description: "ID på utdanningen som skal slettes" } },
      required: ["id"],
    },
  },
  {
    name: "slett_sertifisering",
    description: "Sletter en sertifisering.",
    input_schema: {
      type: "object" as const,
      properties: { id: { type: "string", description: "ID på sertifiseringen som skal slettes" } },
      required: ["id"],
    },
  },
]

type EmployeeWithAll = {
  name: string
  title: string | null
  bio: string | null
  skills: { id: string; name: string; category: string | null }[]
  experiences: { id: string; company: string; title: string | null; yearFrom: number | null; yearTo: number | null }[]
  projects: { id: string; name: string; customer: string | null; yearFrom: number | null; yearTo: number | null }[]
  educations: { id: string; school: string; degree: string | null }[]
  certifications: { id: string; name: string }[]
}

function buildSystemPrompt(e: EmployeeWithAll): string {
  const skills = e.skills.map(s => `  [${s.id}] ${s.name}${s.category ? ` (${s.category})` : ""}`).join("\n") || "  Ingen"
  const exps = e.experiences.map(x => `  [${x.id}] ${x.company}${x.title ? ` – ${x.title}` : ""} ${x.yearFrom ?? ""}–${x.yearTo ?? "nå"}`).join("\n") || "  Ingen"
  const projs = e.projects.map(p => `  [${p.id}] ${p.name}${p.customer ? ` / ${p.customer}` : ""} ${p.yearFrom ?? ""}–${p.yearTo ?? "nå"}`).join("\n") || "  Ingen"
  const edus = e.educations.map(x => `  [${x.id}] ${x.school}${x.degree ? ` – ${x.degree}` : ""}`).join("\n") || "  Ingen"
  const certs = e.certifications.map(x => `  [${x.id}] ${x.name}`).join("\n") || "  Ingen"

  return `Du er CV-assistent for Vaare. Du hjelper ${e.name} med å legge til, redigere og slette innhold på CVen.

## Nåværende CV (med ID-er for redigering)

**Tittel:** ${e.title ?? "ikke satt"}
**Bio:** ${e.bio ?? "ikke satt"}

**Ferdigheter:**
${skills}

**Arbeidserfaring:**
${exps}

**Prosjekter:**
${projs}

**Utdanning:**
${edus}

**Sertifiseringer:**
${certs}

## Instruksjoner
- Svar alltid på norsk
- Du kan legge til, oppdatere og slette innhold – bruk ID-ene over for eksisterende elementer
- Spør etter tidsperiode og teknologier for erfaring/prosjekter
- Bekreft alltid hva som ble lagret, oppdatert eller slettet`
}

async function executeTool(name: string, input: Record<string, unknown>, employeeId: string): Promise<string> {
  switch (name) {
    // ── Legg til ──
    case "lagre_erfaring":
      await prisma.experience.create({
        data: {
          employeeId, company: input.company as string,
          title: (input.title as string) || null,
          description: (input.description as string) || null,
          yearFrom: (input.yearFrom as number) ?? null,
          yearTo: (input.yearTo as number) ?? null,
          monthFrom: (input.monthFrom as number) ?? null,
          monthTo: (input.monthTo as number) ?? null,
        },
      })
      return `Arbeidserfaring hos ${input.company} lagret.`

    case "lagre_prosjekt": {
      const skills = input.skills as string[] | undefined
      await prisma.project.create({
        data: {
          employeeId, name: input.name as string,
          customer: (input.customer as string) || null,
          description: (input.description as string) || null,
          role: (input.role as string) || null,
          yearFrom: (input.yearFrom as number) ?? null,
          yearTo: (input.yearTo as number) ?? null,
          monthFrom: (input.monthFrom as number) ?? null,
          monthTo: (input.monthTo as number) ?? null,
          skills: skills?.length ? JSON.stringify(skills) : null,
        },
      })
      return `Prosjekt «${input.name}» lagret.`
    }

    case "lagre_ferdigheter": {
      const skills = input.skills as Array<{ name: string; category?: string }>
      await prisma.skill.createMany({ data: skills.map(s => ({ employeeId, name: s.name, category: s.category ?? null })) })
      return `${skills.length} ferdighet(er) lagt til.`
    }

    case "lagre_utdanning":
      await prisma.education.create({
        data: {
          employeeId, school: input.school as string,
          degree: (input.degree as string) || null,
          field: (input.field as string) || null,
          yearFrom: (input.yearFrom as number) ?? null,
          yearTo: (input.yearTo as number) ?? null,
        },
      })
      return `Utdanning fra ${input.school} lagret.`

    case "lagre_sertifisering":
      await prisma.certification.create({
        data: {
          employeeId, name: input.name as string,
          issuer: (input.issuer as string) || null,
          year: (input.year as number) ?? null,
        },
      })
      return `Sertifisering «${input.name}» lagret.`

    case "oppdater_grunninfo": {
      const data: Record<string, unknown> = {}
      if (input.title) data.title = input.title
      if (input.phone) data.phone = input.phone
      if (input.bio) data.bio = input.bio
      if (Object.keys(data).length) await prisma.employee.update({ where: { id: employeeId }, data })
      return `Grunninfo oppdatert.`
    }

    // ── Oppdater ──
    case "oppdater_erfaring": {
      const id = input.id as string
      const data: Record<string, unknown> = {}
      if (input.company) data.company = input.company
      if (input.title !== undefined) data.title = (input.title as string) || null
      if (input.description !== undefined) data.description = (input.description as string) || null
      if (input.yearFrom !== undefined) data.yearFrom = (input.yearFrom as number) ?? null
      if (input.yearTo !== undefined) data.yearTo = (input.yearTo as number) ?? null
      if (input.monthFrom !== undefined) data.monthFrom = (input.monthFrom as number) ?? null
      if (input.monthTo !== undefined) data.monthTo = (input.monthTo as number) ?? null
      await prisma.experience.update({ where: { id }, data })
      return `Erfaring oppdatert.`
    }

    case "oppdater_prosjekt": {
      const id = input.id as string
      const data: Record<string, unknown> = {}
      if (input.name) data.name = input.name
      if (input.customer !== undefined) data.customer = (input.customer as string) || null
      if (input.description !== undefined) data.description = (input.description as string) || null
      if (input.role !== undefined) data.role = (input.role as string) || null
      if (input.yearFrom !== undefined) data.yearFrom = (input.yearFrom as number) ?? null
      if (input.yearTo !== undefined) data.yearTo = (input.yearTo as number) ?? null
      if (input.monthFrom !== undefined) data.monthFrom = (input.monthFrom as number) ?? null
      if (input.monthTo !== undefined) data.monthTo = (input.monthTo as number) ?? null
      if (input.skills) data.skills = JSON.stringify(input.skills)
      await prisma.project.update({ where: { id }, data })
      return `Prosjekt oppdatert.`
    }

    // ── Slett ──
    case "slett_erfaring":
      await prisma.experience.delete({ where: { id: input.id as string } })
      return `Erfaring slettet.`

    case "slett_prosjekt":
      await prisma.project.delete({ where: { id: input.id as string } })
      return `Prosjekt slettet.`

    case "slett_ferdighet":
      await prisma.skill.delete({ where: { id: input.id as string } })
      return `Ferdighet slettet.`

    case "slett_utdanning":
      await prisma.education.delete({ where: { id: input.id as string } })
      return `Utdanning slettet.`

    case "slett_sertifisering":
      await prisma.certification.delete({ where: { id: input.id as string } })
      return `Sertifisering slettet.`

    default:
      return `Ukjent verktøy: ${name}`
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  await connection()

  const session = await auth()
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params

  if (!canEdit(session, id)) {
    return Response.json({ error: "Ingen tilgang" }, { status: 403 })
  }

  const { messages } = await request.json() as { messages: Anthropic.MessageParam[] }

  const employee = await prisma.employee.findUnique({
    where: { id },
    include: { skills: true, experiences: true, projects: true, educations: true, certifications: true },
  })

  if (!employee) return Response.json({ error: "Ikke funnet" }, { status: 404 })

  const systemPrompt = buildSystemPrompt(employee)
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: unknown) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))

      let currentMessages: Anthropic.MessageParam[] = messages

      try {
        let continueLoop = true
        while (continueLoop) {
          const msgStream = client.messages.stream({
            model: "claude-opus-4-8",
            max_tokens: 2048,
            system: systemPrompt,
            tools,
            messages: currentMessages,
          })

          for await (const event of msgStream) {
            if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
              send({ type: "delta", text: event.delta.text })
            }
          }

          const final = await msgStream.finalMessage()

          if (final.stop_reason === "tool_use") {
            const toolResults: Anthropic.ToolResultBlockParam[] = []
            for (const block of final.content) {
              if (block.type === "tool_use") {
                send({ type: "tool_start", tool: block.name })
                const result = await executeTool(block.name, block.input as Record<string, unknown>, id)
                toolResults.push({ type: "tool_result", tool_use_id: block.id, content: result })
                send({ type: "tool_done", tool: block.name, result })
              }
            }
            currentMessages = [
              ...currentMessages,
              { role: "assistant", content: final.content },
              { role: "user", content: toolResults },
            ]
          } else {
            continueLoop = false
            send({ type: "done" })
          }
        }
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

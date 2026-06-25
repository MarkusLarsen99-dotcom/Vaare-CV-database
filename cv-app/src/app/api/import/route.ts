import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { parseFlowcaseJSON } from "@/lib/flowcase"
import { fetchAsDataUrl } from "@/lib/image"

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const formData = await request.formData()
  const file = formData.get("file") as File | null

  if (!file) {
    return NextResponse.json({ error: "Ingen fil lastet opp" }, { status: 400 })
  }

  let raw: unknown
  try {
    const text = await file.text()
    raw = JSON.parse(text)
  } catch {
    return NextResponse.json({ error: "Ugyldig JSON-fil" }, { status: 400 })
  }

  let parsed
  try {
    parsed = parseFlowcaseJSON(raw)
  } catch {
    return NextResponse.json({ error: "Kunne ikke tolke Flowcase-data" }, { status: 422 })
  }

  const employee = await prisma.employee.create({
    data: {
      name: parsed.name,
      email: parsed.email || null,
      title: parsed.title || null,
      phone: parsed.phone || null,
      photo: parsed.photo ? (await fetchAsDataUrl(parsed.photo) ?? parsed.photo) : null,
      bio: parsed.bio || null,
      nationality: parsed.nationality || null,
      birthYear: parsed.birthYear ?? null,
      skills: {
        create: parsed.skills.map((s) => ({
          name: s.name,
          category: s.category || null,
        })),
      },
      educations: {
        create: parsed.educations.map((e) => ({
          school: e.school,
          degree: e.degree || null,
          field: e.field || null,
          yearFrom: e.yearFrom ?? null,
          yearTo: e.yearTo ?? null,
        })),
      },
      experiences: {
        create: parsed.experiences.map((e) => ({
          company: e.company,
          title: e.title || null,
          description: e.description || null,
          yearFrom: e.yearFrom ?? null,
          yearTo: e.yearTo ?? null,
          monthFrom: e.monthFrom ?? null,
          monthTo: e.monthTo ?? null,
        })),
      },
      projects: {
        create: parsed.projects.map((p) => ({
          name: p.name,
          customer: p.customer || null,
          description: p.description || null,
          role: p.role || null,
          yearFrom: p.yearFrom ?? null,
          yearTo: p.yearTo ?? null,
          monthFrom: p.monthFrom ?? null,
          monthTo: p.monthTo ?? null,
          skills: p.skills || null,
        })),
      },
      languages: {
        create: parsed.languages.map((l) => ({
          name: l.name,
          level: l.level || null,
        })),
      },
      certifications: {
        create: parsed.certifications.map((c) => ({
          name: c.name,
          issuer: c.issuer || null,
          year: c.year ?? null,
        })),
      },
    },
  })

  return NextResponse.json({ id: employee.id, name: employee.name }, { status: 201 })
}

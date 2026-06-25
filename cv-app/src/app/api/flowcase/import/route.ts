import { NextRequest, NextResponse } from "next/server"
import { connection } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { parseFlowcaseJSON } from "@/lib/flowcase"
import { fetchAsDataUrl } from "@/lib/image"

export async function POST(request: NextRequest) {
  await connection()

  try {
    const session = await auth()
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { userId, cvId } = await request.json()
    if (!userId || !cvId) {
      return NextResponse.json({ error: "Mangler userId eller cvId" }, { status: 400 })
    }

    const subdomain = process.env.FLOWCASE_SUBDOMAIN
    const apiKey = process.env.FLOWCASE_API_KEY

    if (!subdomain || !apiKey) {
      return NextResponse.json({ error: "Flowcase er ikke konfigurert" }, { status: 503 })
    }

    const res = await fetch(
      `https://${subdomain}.flowcase.com/api/v3/cvs/${userId}/${cvId}`,
      { headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" } }
    )

    if (!res.ok) {
      const body = await res.text()
      return NextResponse.json(
        { error: `Flowcase svarte med ${res.status}`, details: body },
        { status: res.status }
      )
    }

    const raw = await res.json()

    let parsed
    try {
      parsed = parseFlowcaseJSON(raw)
    } catch (e) {
      return NextResponse.json(
        { error: "Kunne ikke tolke CV-data fra Flowcase", details: String(e) },
        { status: 422 }
      )
    }

    // Strip email if it already exists to avoid unique constraint error
    const emailInUse = parsed.email
      ? await prisma.employee.findUnique({ where: { email: parsed.email } })
      : null

    const employee = await prisma.employee.create({
      data: {
        name: parsed.name,
        email: emailInUse ? null : (parsed.email || null),
        title: parsed.title || null,
        phone: parsed.phone || null,
        photo: parsed.photo ? (await fetchAsDataUrl(parsed.photo) ?? parsed.photo) : null,
        bio: parsed.bio || null,
        nationality: parsed.nationality || null,
        birthYear: parsed.birthYear ?? null,
        skills: { create: parsed.skills.map((s) => ({ name: s.name, category: s.category || null })) },
        educations: {
          create: parsed.educations.map((e) => ({
            school: e.school, degree: e.degree || null, field: e.field || null,
            yearFrom: e.yearFrom ?? null, yearTo: e.yearTo ?? null,
          })),
        },
        experiences: {
          create: parsed.experiences.map((e) => ({
            company: e.company, title: e.title || null, description: e.description || null,
            yearFrom: e.yearFrom ?? null, yearTo: e.yearTo ?? null,
            monthFrom: e.monthFrom ?? null, monthTo: e.monthTo ?? null,
          })),
        },
        projects: {
          create: parsed.projects.map((p) => ({
            name: p.name, customer: p.customer || null, description: p.description || null,
            role: p.role || null, yearFrom: p.yearFrom ?? null, yearTo: p.yearTo ?? null,
            monthFrom: p.monthFrom ?? null, monthTo: p.monthTo ?? null, skills: p.skills || null,
          })),
        },
        languages: { create: parsed.languages.map((l) => ({ name: l.name, level: l.level || null })) },
        certifications: {
          create: parsed.certifications.map((c) => ({
            name: c.name, issuer: c.issuer || null, year: c.year ?? null,
          })),
        },
      },
    })

    return NextResponse.json({ id: employee.id, name: employee.name }, { status: 201 })
  } catch (e) {
    console.error("Flowcase import error:", e)
    return NextResponse.json(
      { error: "Intern serverfeil", details: String(e) },
      { status: 500 }
    )
  }
}

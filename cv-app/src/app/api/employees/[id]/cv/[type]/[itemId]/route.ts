import { NextRequest, NextResponse } from "next/server"
import { connection } from "next/server"
import { auth, canEdit } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

type Params = { id: string; type: string; itemId: string }

const ALLOWED_TYPES = ["skills", "experiences", "projects", "educations", "certifications", "languages"]

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<Params> },
) {
  await connection()
  const session = await auth()
  const { id, type, itemId } = await params

  if (!session || !canEdit(session, id)) {
    return NextResponse.json({ error: "Ingen tilgang" }, { status: 403 })
  }
  if (!ALLOWED_TYPES.includes(type)) {
    return NextResponse.json({ error: "Ugyldig type" }, { status: 400 })
  }

  const body = await request.json()

  switch (type) {
    case "experiences":
      await prisma.experience.update({
        where: { id: itemId },
        data: {
          company: body.company,
          title: body.title || null,
          description: body.description || null,
          yearFrom: body.yearFrom ?? null,
          yearTo: body.yearTo ?? null,
          monthFrom: body.monthFrom ?? null,
          monthTo: body.monthTo ?? null,
        },
      })
      break
    case "projects": {
      const skills = body.skills as string[] | undefined
      await prisma.project.update({
        where: { id: itemId },
        data: {
          name: body.name,
          customer: body.customer || null,
          description: body.description || null,
          role: body.role || null,
          yearFrom: body.yearFrom ?? null,
          yearTo: body.yearTo ?? null,
          monthFrom: body.monthFrom ?? null,
          monthTo: body.monthTo ?? null,
          skills: skills?.length ? JSON.stringify(skills) : null,
        },
      })
      break
    }
    case "educations":
      await prisma.education.update({
        where: { id: itemId },
        data: {
          school: body.school,
          degree: body.degree || null,
          field: body.field || null,
          yearFrom: body.yearFrom ?? null,
          yearTo: body.yearTo ?? null,
        },
      })
      break
    case "certifications":
      await prisma.certification.update({
        where: { id: itemId },
        data: { name: body.name, issuer: body.issuer || null, year: body.year ?? null },
      })
      break
    case "languages":
      await prisma.language.update({
        where: { id: itemId },
        data: { name: body.name, level: body.level || null },
      })
      break
    case "skills":
      await prisma.skill.update({
        where: { id: itemId },
        data: { name: body.name, category: body.category || null },
      })
      break
  }

  return NextResponse.json({ ok: true })
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<Params> },
) {
  await connection()
  const session = await auth()
  const { id, type, itemId } = await params

  if (!session || !canEdit(session, id)) {
    return NextResponse.json({ error: "Ingen tilgang" }, { status: 403 })
  }
  if (!ALLOWED_TYPES.includes(type)) {
    return NextResponse.json({ error: "Ugyldig type" }, { status: 400 })
  }

  switch (type) {
    case "skills":        await prisma.skill.delete({ where: { id: itemId } }); break
    case "experiences":   await prisma.experience.delete({ where: { id: itemId } }); break
    case "projects":      await prisma.project.delete({ where: { id: itemId } }); break
    case "educations":    await prisma.education.delete({ where: { id: itemId } }); break
    case "certifications":await prisma.certification.delete({ where: { id: itemId } }); break
    case "languages":     await prisma.language.delete({ where: { id: itemId } }); break
  }

  return new NextResponse(null, { status: 204 })
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<Params> },
) {
  await connection()
  const session = await auth()
  const { id, type } = await params

  if (!session || !canEdit(session, id)) {
    return NextResponse.json({ error: "Ingen tilgang" }, { status: 403 })
  }

  const body = await request.json()

  switch (type) {
    case "skills":
      await prisma.skill.create({ data: { employeeId: id, name: body.name, category: body.category || null } })
      break
    case "experiences":
      await prisma.experience.create({
        data: {
          employeeId: id, company: body.company,
          title: body.title || null, description: body.description || null,
          yearFrom: body.yearFrom ?? null, yearTo: body.yearTo ?? null,
          monthFrom: body.monthFrom ?? null, monthTo: body.monthTo ?? null,
        },
      })
      break
    case "projects": {
      const skills = body.skills as string[] | undefined
      await prisma.project.create({
        data: {
          employeeId: id, name: body.name,
          customer: body.customer || null, description: body.description || null,
          role: body.role || null,
          yearFrom: body.yearFrom ?? null, yearTo: body.yearTo ?? null,
          monthFrom: body.monthFrom ?? null, monthTo: body.monthTo ?? null,
          skills: skills?.length ? JSON.stringify(skills) : null,
        },
      })
      break
    }
    case "educations":
      await prisma.education.create({
        data: {
          employeeId: id, school: body.school,
          degree: body.degree || null, field: body.field || null,
          yearFrom: body.yearFrom ?? null, yearTo: body.yearTo ?? null,
        },
      })
      break
    case "certifications":
      await prisma.certification.create({
        data: { employeeId: id, name: body.name, issuer: body.issuer || null, year: body.year ?? null },
      })
      break
    case "languages":
      await prisma.language.create({ data: { employeeId: id, name: body.name, level: body.level || null } })
      break
    default:
      return NextResponse.json({ error: "Ugyldig type" }, { status: 400 })
  }

  return NextResponse.json({ ok: true }, { status: 201 })
}

import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const employee = await prisma.employee.findUnique({
    where: { id },
    include: {
      skills: true,
      educations: true,
      experiences: true,
      projects: true,
      languages: true,
      certifications: true,
    },
  })

  if (!employee) return NextResponse.json({ error: "Not found" }, { status: 404 })

  return NextResponse.json(employee)
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  await prisma.employee.delete({ where: { id } })

  return new NextResponse(null, { status: 204 })
}

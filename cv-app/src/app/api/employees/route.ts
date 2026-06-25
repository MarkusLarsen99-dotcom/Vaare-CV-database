import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const employees = await prisma.employee.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true, title: true, createdAt: true },
  })

  return NextResponse.json(employees)
}

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await request.json()
  const { name, email, title, phone, bio } = body

  if (!name?.trim()) {
    return NextResponse.json({ error: "Navn er påkrevd" }, { status: 400 })
  }

  const employee = await prisma.employee.create({
    data: { name: name.trim(), email: email?.trim() || null, title, phone, bio },
  })

  return NextResponse.json(employee, { status: 201 })
}

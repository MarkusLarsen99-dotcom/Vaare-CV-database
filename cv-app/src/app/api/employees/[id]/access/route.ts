import { NextRequest, NextResponse } from "next/server"
import { connection } from "next/server"
import { auth, isAdmin } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

function generatePassword(): string {
  const words = ["sol", "vind", "hav", "fjord", "topp", "sti", "dal", "eng"]
  const w1 = words[Math.floor(Math.random() * words.length)]
  const w2 = words[Math.floor(Math.random() * words.length)]
  const num = Math.floor(Math.random() * 900) + 100
  return `${w1}-${w2}-${num}`
}

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  await connection()

  const session = await auth()
  if (!session || !isAdmin(session)) {
    return NextResponse.json({ error: "Kun admin kan gjøre dette" }, { status: 403 })
  }

  const { id } = await params

  const employee = await prisma.employee.findUnique({ where: { id } })
  if (!employee) return NextResponse.json({ error: "Ikke funnet" }, { status: 404 })
  if (employee.userId) return NextResponse.json({ error: "Har allerede tilgang" }, { status: 409 })
  if (!employee.email) {
    return NextResponse.json(
      { error: "Ansatt mangler e-post. Legg til e-post først." },
      { status: 400 },
    )
  }

  const plainPassword = generatePassword()
  const hashed = await bcrypt.hash(plainPassword, 12)

  const existingUser = await prisma.user.findUnique({ where: { email: employee.email } })
  let user
  if (existingUser) {
    user = await prisma.user.update({
      where: { id: existingUser.id },
      data: { password: hashed, role: "employee" },
    })
  } else {
    user = await prisma.user.create({
      data: {
        email: employee.email,
        name: employee.name,
        password: hashed,
        role: "employee",
      },
    })
  }

  await prisma.employee.update({ where: { id }, data: { userId: user.id } })

  return NextResponse.json({ email: employee.email, password: plainPassword }, { status: 201 })
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  await connection()

  const session = await auth()
  if (!session || !isAdmin(session)) {
    return NextResponse.json({ error: "Kun admin kan gjøre dette" }, { status: 403 })
  }

  const { id } = await params
  const employee = await prisma.employee.findUnique({
    where: { id },
    select: { userId: true },
  })
  if (!employee?.userId) return NextResponse.json({ error: "Har ingen tilgang" }, { status: 400 })

  await prisma.employee.update({ where: { id }, data: { userId: null } })
  await prisma.user.delete({ where: { id: employee.userId } })

  return new NextResponse(null, { status: 204 })
}

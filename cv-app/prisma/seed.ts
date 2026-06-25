import { PrismaLibSql } from "@prisma/adapter-libsql"
import { PrismaClient } from "../src/generated/prisma/client"
import bcrypt from "bcryptjs"
import { readFileSync } from "fs"
import { resolve } from "path"

// Parse .env manually
const envPath = resolve(process.cwd(), ".env")
const envContent = readFileSync(envPath, "utf-8")
for (const line of envContent.split("\n")) {
  const match = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/)
  if (match) {
    const key = match[1]
    const value = match[2].trim().replace(/^["']|["']$/g, "")
    process.env[key] = value
  }
}

const dbUrl = process.env.DATABASE_URL
console.log("DATABASE_URL:", dbUrl)

if (!dbUrl) {
  console.error("DATABASE_URL er ikke satt")
  process.exit(1)
}

async function main() {
  const adapter = new PrismaLibSql({ url: dbUrl! })
  const prisma = new PrismaClient({ adapter })

  const password = await bcrypt.hash("vaare2025", 12)

  await prisma.user.upsert({
    where: { email: "markus@vaare.pro" },
    update: { role: "admin" },
    create: {
      email: "markus@vaare.pro",
      name: "Markus Larsen",
      password,
      role: "admin",
    },
  })

  console.log("✓ Admin-bruker markus@vaare.pro seeded (passord: vaare2025)")
  await prisma.$disconnect()
}

main().catch((e) => { console.error(e); process.exit(1) })

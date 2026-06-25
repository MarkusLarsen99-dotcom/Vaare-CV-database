import { NextRequest, NextResponse } from "next/server"
import { connection } from "next/server"
import { auth } from "@/lib/auth"

export async function GET(request: NextRequest) {
  await connection()

  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const q = request.nextUrl.searchParams.get("q")?.trim()
  if (!q) return NextResponse.json({ error: "Mangler søkebegrep" }, { status: 400 })

  const subdomain = process.env.FLOWCASE_SUBDOMAIN
  const apiKey = process.env.FLOWCASE_API_KEY

  if (!subdomain || !apiKey) {
    return NextResponse.json(
      { error: "Flowcase er ikke konfigurert. Sett FLOWCASE_SUBDOMAIN og FLOWCASE_API_KEY i .env." },
      { status: 503 }
    )
  }

  const res = await fetch(`https://${subdomain}.flowcase.com/api/v4/search`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      size: 50,
      must: [{ query: { value: q } }],
    }),
  })

  const data = await res.json()

  if (!res.ok) {
    return NextResponse.json(
      { error: `Flowcase svarte med ${res.status}`, details: data },
      { status: res.status }
    )
  }

  return NextResponse.json(data)
}

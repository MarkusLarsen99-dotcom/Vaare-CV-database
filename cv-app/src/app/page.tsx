import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"

export default async function Home() {
  const session = await auth()
  if (!session) redirect("/login")

  // Employees go directly to their own CV
  if (session.user.role === "employee" && session.user.employeeId) {
    redirect(`/dashboard/employees/${session.user.employeeId}`)
  }

  redirect("/dashboard")
}

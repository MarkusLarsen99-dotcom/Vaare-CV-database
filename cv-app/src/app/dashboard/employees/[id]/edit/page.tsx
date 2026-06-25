import { prisma } from "@/lib/prisma"
import { notFound, redirect } from "next/navigation"
import { auth, canEdit } from "@/lib/auth"
import { CvEditor } from "./CvEditor"

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await auth()
  if (!session) redirect("/login")
  if (!canEdit(session, id)) redirect(`/dashboard/employees/${id}`)

  const employee = await prisma.employee.findUnique({
    where: { id },
    include: {
      skills: { orderBy: { category: "asc" } },
      experiences: { orderBy: { yearFrom: "desc" } },
      projects: { orderBy: { yearFrom: "desc" } },
      educations: { orderBy: { yearFrom: "desc" } },
      certifications: true,
      languages: true,
    },
  })

  if (!employee) notFound()

  return <CvEditor employee={employee} />
}

import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Mail, Phone, Globe, Sparkles, Pencil } from "lucide-react"
import { formatPeriod } from "@/lib/utils"
import { auth, canEdit, isAdmin } from "@/lib/auth"
import { AccessButtons } from "./AccessButtons"
import { DeleteEmployeeButton } from "./DeleteEmployeeButton"

export default async function EmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const [employee, session] = await Promise.all([
    prisma.employee.findUnique({
      where: { id },
      include: {
        skills: { orderBy: { category: "asc" } },
        educations: { orderBy: { yearFrom: "desc" } },
        experiences: { orderBy: { yearFrom: "desc" } },
        projects: { orderBy: { yearFrom: "desc" } },
        languages: true,
        certifications: true,
      },
    }),
    auth(),
  ])

  if (!employee) notFound()
  if (!session) notFound()

  const skillsByCategory = employee.skills.reduce<Record<string, typeof employee.skills>>(
    (acc, skill) => {
      const cat = skill.category ?? "Generelt"
      if (!acc[cat]) acc[cat] = []
      acc[cat].push(skill)
      return acc
    },
    {}
  )

  const userCanEdit = canEdit(session, id)
  const userIsAdmin = isAdmin(session)

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <Link href="/dashboard/employees" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft size={14} />
          Alle konsulenter
        </Link>
        <div className="flex items-center gap-2">
          {/* Admin: slett konsulent */}
          {userIsAdmin && (
            <DeleteEmployeeButton employeeId={id} employeeName={employee.name} />
          )}

          {/* Admin: gi/fjern CV-tilgang */}
          {userIsAdmin && (
            <AccessButtons
              employeeId={id}
              hasAccess={!!employee.userId}
              employeeEmail={employee.email}
            />
          )}
          {/* Eier eller admin: rediger + AI-chat */}
          {userCanEdit && (
            <>
              <Link
                href={`/dashboard/employees/${id}/edit`}
                className="flex items-center gap-2 px-4 py-2 border border-border text-sm font-medium rounded-lg hover:bg-muted transition-colors"
              >
                <Pencil size={15} />
                Rediger CV
              </Link>
              <Link
                href={`/dashboard/employees/${id}/chat`}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:opacity-90 transition-opacity"
              >
                <Sparkles size={15} />
                Oppdater med AI
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border p-6 mb-6">
        <div className="flex items-start gap-4">
          {employee.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={employee.photo} alt={employee.name} className="w-16 h-16 rounded-2xl object-cover shrink-0" />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center text-white font-bold text-xl shrink-0">
              {employee.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-foreground">{employee.name}</h1>
            {employee.title && <p className="text-muted-foreground mt-0.5">{employee.title}</p>}
            <div className="flex flex-wrap gap-4 mt-3 text-sm text-muted-foreground">
              {employee.email && (
                <a href={`mailto:${employee.email}`} className="flex items-center gap-1.5 hover:text-foreground">
                  <Mail size={14} /> {employee.email}
                </a>
              )}
              {employee.phone && <span className="flex items-center gap-1.5"><Phone size={14} /> {employee.phone}</span>}
              {employee.nationality && <span className="flex items-center gap-1.5"><Globe size={14} /> {employee.nationality}</span>}
            </div>
          </div>
        </div>
        {employee.bio && (
          <p className="mt-4 text-sm text-foreground leading-relaxed border-t border-border pt-4">{employee.bio}</p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          {Object.keys(skillsByCategory).length > 0 && (
            <Section title="Ferdigheter">
              {Object.entries(skillsByCategory).map(([cat, skills]) => (
                <div key={cat} className="mb-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{cat}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map((s) => (
                      <span key={s.id} className="px-2.5 py-0.5 bg-muted text-foreground text-xs rounded-full">{s.name}</span>
                    ))}
                  </div>
                </div>
              ))}
            </Section>
          )}

          {employee.languages.length > 0 && (
            <Section title="Språk">
              {employee.languages.map((l) => (
                <div key={l.id} className="flex justify-between text-sm py-1">
                  <span className="text-foreground">{l.name}</span>
                  {l.level && <span className="text-muted-foreground">{l.level}</span>}
                </div>
              ))}
            </Section>
          )}

          {employee.educations.length > 0 && (
            <Section title="Utdanning">
              {employee.educations.map((e) => (
                <div key={e.id} className="mb-3 last:mb-0">
                  <p className="font-medium text-sm text-foreground">{e.school}</p>
                  {e.degree && <p className="text-xs text-muted-foreground">{e.degree}</p>}
                  {e.field && <p className="text-xs text-muted-foreground">{e.field}</p>}
                  {e.yearFrom && <p className="text-xs text-muted-foreground mt-0.5">{formatPeriod(e.yearFrom, e.yearTo)}</p>}
                </div>
              ))}
            </Section>
          )}

          {employee.certifications.length > 0 && (
            <Section title="Sertifiseringer">
              {employee.certifications.map((c) => (
                <div key={c.id} className="mb-2 last:mb-0">
                  <p className="font-medium text-sm text-foreground">{c.name}</p>
                  {c.issuer && <p className="text-xs text-muted-foreground">{c.issuer}</p>}
                  {c.year && <p className="text-xs text-muted-foreground">{c.year}</p>}
                </div>
              ))}
            </Section>
          )}
        </div>

        <div className="lg:col-span-2 space-y-6">
          {employee.experiences.length > 0 && (
            <Section title="Arbeidserfaring">
              {employee.experiences.map((e) => (
                <div key={e.id} className="mb-4 last:mb-0 border-l-2 border-border pl-4">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <p className="font-semibold text-sm text-foreground">{e.company}</p>
                      {e.title && <p className="text-xs text-accent">{e.title}</p>}
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {formatPeriod(e.yearFrom, e.yearTo, e.monthFrom, e.monthTo)}
                    </span>
                  </div>
                  {e.description && <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{e.description}</p>}
                </div>
              ))}
            </Section>
          )}

          {employee.projects.length > 0 && (
            <Section title="Prosjekter">
              {employee.projects.map((p) => {
                const projectSkills: string[] = p.skills ? JSON.parse(p.skills) : []
                return (
                  <div key={p.id} className="mb-4 last:mb-0 border-l-2 border-border pl-4">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="font-semibold text-sm text-foreground">{p.name}</p>
                        {p.customer && p.customer !== p.name && <p className="text-xs text-muted-foreground">Kunde: {p.customer}</p>}
                        {p.role && <p className="text-xs text-accent">{p.role}</p>}
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {formatPeriod(p.yearFrom, p.yearTo, p.monthFrom, p.monthTo)}
                      </span>
                    </div>
                    {p.description && <p className="text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-3">{p.description}</p>}
                    {projectSkills.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {projectSkills.map((s) => (
                          <span key={s} className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-full">{s}</span>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </Section>
          )}
        </div>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-card rounded-xl border border-border p-5">
      <h2 className="font-semibold text-sm text-foreground mb-3 pb-2 border-b border-border">{title}</h2>
      {children}
    </div>
  )
}

import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { UserPlus, Search, Sparkles } from "lucide-react"
import { auth, canEdit } from "@/lib/auth"

export default async function EmployeesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q } = await searchParams

  const [employees, session] = await Promise.all([
    prisma.employee.findMany({
      where: q
        ? { OR: [{ name: { contains: q } }, { title: { contains: q } }] }
        : undefined,
      orderBy: { name: "asc" },
      select: { id: true, name: true, title: true, photo: true, _count: { select: { skills: true, projects: true } } },
    }),
    auth(),
  ])

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Konsulenter</h1>
          <p className="text-muted-foreground text-sm mt-1">{employees.length} konsulenter</p>
        </div>
        <Link href="/dashboard/employees/new" className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:opacity-90 transition-opacity">
          <UserPlus size={16} />
          Ny konsulent
        </Link>
      </div>

      <form className="relative mb-6">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          name="q"
          defaultValue={q}
          placeholder="Søk på navn eller tittel…"
          className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </form>

      {employees.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-sm">Ingen konsulenter funnet.</p>
          {!q && (
            <Link href="/dashboard/import" className="inline-block mt-3 text-sm text-primary hover:underline">
              Importer fra Flowcase →
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {employees.map((e) => {
            const showChat = session ? canEdit(session, e.id) : false
            return (
              <div
                key={e.id}
                className="bg-card rounded-xl border border-border p-5 hover:shadow-md hover:border-primary/30 transition-all flex flex-col gap-3"
              >
                {/* Klikk på toppen → CV-side */}
                <Link href={`/dashboard/employees/${e.id}`} className="flex items-center gap-3 min-w-0">
                  {e.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={e.photo} alt={e.name} className="w-10 h-10 rounded-full object-cover shrink-0" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-semibold text-sm shrink-0">
                      {e.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground truncate">{e.name}</p>
                    {e.title && <p className="text-xs text-muted-foreground truncate">{e.title}</p>}
                  </div>
                </Link>

                {/* Bunn: stats + chat-knapp */}
                <div className="flex items-center justify-between">
                  <div className="flex gap-3 text-xs text-muted-foreground">
                    <span>{e._count.skills} ferdigheter</span>
                    <span>·</span>
                    <span>{e._count.projects} prosjekter</span>
                  </div>
                  {showChat && (
                    <Link
                      href={`/dashboard/employees/${e.id}/chat`}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 bg-primary/10 text-primary text-xs font-medium rounded-lg hover:bg-primary/20 transition-colors"
                    >
                      <Sparkles size={12} />
                      Oppdater
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

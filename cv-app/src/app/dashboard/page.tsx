import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { Users, Upload, UserPlus } from "lucide-react"

export default async function DashboardPage() {
  const [employeeCount, recentEmployees] = await Promise.all([
    prisma.employee.count(),
    prisma.employee.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, name: true, title: true, createdAt: true },
    }),
  ])

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">Oversikt</h1>
        <p className="text-muted-foreground mt-1 text-sm">Vaare CV-database</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCard label="Konsulenter" value={employeeCount} icon={<Users size={20} />} color="bg-primary" />
        <StatCard label="Importer CV" value="+" icon={<Upload size={20} />} color="bg-accent" href="/dashboard/import" />
        <StatCard label="Ny konsulent" value="+" icon={<UserPlus size={20} />} color="bg-emerald-600" href="/dashboard/employees/new" />
      </div>

      <div className="bg-card rounded-xl border border-border">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-semibold text-foreground">Siste lagt til</h2>
          <Link href="/dashboard/employees" className="text-sm text-primary hover:underline">Se alle →</Link>
        </div>

        {recentEmployees.length === 0 ? (
          <div className="px-6 py-12 text-center text-muted-foreground text-sm">
            Ingen konsulenter ennå.{" "}
            <Link href="/dashboard/import" className="text-primary hover:underline">Importer fra Flowcase</Link>
            {" "}eller{" "}
            <Link href="/dashboard/employees/new" className="text-primary hover:underline">legg til manuelt</Link>.
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {recentEmployees.map((e) => (
              <li key={e.id}>
                <Link href={`/dashboard/employees/${e.id}`} className="flex items-center justify-between px-6 py-3 hover:bg-muted transition-colors">
                  <div>
                    <p className="font-medium text-sm text-foreground">{e.name}</p>
                    {e.title && <p className="text-xs text-muted-foreground">{e.title}</p>}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(e.createdAt).toLocaleDateString("no-NO")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function StatCard({ label, value, icon, color, href }: {
  label: string; value: number | string; icon: React.ReactNode; color: string; href?: string
}) {
  const inner = (
    <div className="bg-card rounded-xl border border-border p-5 flex items-center gap-4 hover:shadow-sm transition-shadow">
      <div className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center text-white shrink-0`}>{icon}</div>
      <div>
        <p className="text-2xl font-bold text-foreground">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  )
  if (href) return <Link href={href}>{inner}</Link>
  return inner
}

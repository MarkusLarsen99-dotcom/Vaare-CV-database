import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Users, Upload, LayoutDashboard, LogOut, FileSearch } from "lucide-react"
import { signOut } from "@/lib/auth"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session) redirect("/login")

  return (
    <div className="flex h-screen bg-background">
      <aside className="w-60 flex flex-col bg-primary text-white shrink-0">
        <div className="px-4 py-4 border-b border-white/10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/vaare-logo2.jpg" alt="Vaare" className="w-full h-auto object-contain" />
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          <NavLink href="/dashboard" icon={<LayoutDashboard size={16} />}>Oversikt</NavLink>
          <NavLink href="/dashboard/employees" icon={<Users size={16} />}>Konsulenter</NavLink>
          <NavLink href="/dashboard/import" icon={<Upload size={16} />}>Importer CV</NavLink>
          <NavLink href="/dashboard/anbud" icon={<FileSearch size={16} />}>Finn til anbud</NavLink>
        </nav>

        <div className="px-3 py-4 border-t border-white/10">
          <div className="px-3 py-2 mb-2">
            <p className="text-xs text-white/60 truncate">{session.user?.email}</p>
            <p className="text-sm font-medium truncate">{session.user?.name}</p>
          </div>
          <form action={async () => { "use server"; await signOut({ redirectTo: "/login" }) }}>
            <button type="submit" className="flex items-center gap-2 w-full px-3 py-2 text-sm text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
              <LogOut size={16} />
              Logg ut
            </button>
          </form>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  )
}

function NavLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 px-3 py-2 text-sm text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
      {icon}{children}
    </Link>
  )
}

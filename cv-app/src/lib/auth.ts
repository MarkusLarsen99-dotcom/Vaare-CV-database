import NextAuth, { type DefaultSession } from "next-auth"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      email: string
      name: string
      role: "admin" | "employee"
      employeeId: string | null
    } & DefaultSession["user"]
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "E-post", type: "email" },
        password: { label: "Passord", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null

        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string },
          include: { employee: { select: { id: true } } },
        })

        if (!user) return null

        const passwordMatch = await bcrypt.compare(
          credentials.password as string,
          user.password
        )

        if (!passwordMatch) return null

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role as "admin" | "employee",
          employeeId: user.employee?.id ?? null,
        }
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = (user as { role: string }).role
        token.employeeId = (user as { employeeId: string | null }).employeeId
      }
      return token
    },
    session({ session, token }) {
      session.user.id = token.id as string
      session.user.role = token.role as "admin" | "employee"
      session.user.employeeId = (token.employeeId as string | null) ?? null
      return session
    },
  },
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
})

export function isAdmin(session: { user: { role: string } }): boolean {
  return session.user.role === "admin"
}

export function canEdit(
  session: { user: { role: string; employeeId: string | null } },
  employeeId: string,
): boolean {
  if (session.user.role === "admin") return true
  return session.user.employeeId === employeeId
}

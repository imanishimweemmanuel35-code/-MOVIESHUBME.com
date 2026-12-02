import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./database";

function countryFromTrustedHost(request: Request) {
  // These headers are only trustworthy when the production origin is reachable
  // through a proxy that overwrites them (for example, Cloudflare or Vercel).
  const value = request.headers.get("cf-ipcountry") ?? request.headers.get("x-vercel-ip-country");
  const country = value?.trim().toUpperCase();
  return country && /^[A-Z]{2}$/.test(country) && country !== "XX" ? country : null;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        if (!credentials?.email || !credentials?.password) return null;

        const email = String(credentials.email).trim().toLowerCase();
        const password = String(credentials.password);

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user || user.status !== "active") return null;

        const passwordMatch = await bcrypt.compare(
          password,
          user.passwordHash
        );

        if (!passwordMatch) return null;

        await prisma.$executeRaw`UPDATE "User" SET "lastLoginAt" = ${new Date()}, "lastLoginCountry" = ${countryFromTrustedHost(request)} WHERE "id" = ${user.id}`;

        return { id: user.id, name: user.name, email: user.email, role: user.role };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.role = (user as { role?: string }).role;
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const user = token.sub ? await prisma.user.findUnique({ where: { id: token.sub }, select: { role: true, status: true } }) : null;
        (session.user as { id?: string }).id = token.sub;
        (session.user as { role?: string }).role = user?.status === "active" ? user.role : "suspended";
      }
      return session;
    },
  },
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
});

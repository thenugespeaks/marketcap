import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { getDb } from "@/lib/db";

// The config is a function so it's built per request: the database client must
// not be shared across requests on Cloudflare Workers, and env vars are read
// when the request runs rather than when the module first loads.
export const { handlers, signIn, signOut, auth } = NextAuth(() => ({
  adapter: PrismaAdapter(getDb()),
  // Cloudflare Workers isn't auto-detected by Auth.js; trust the Host header Cloudflare forwards.
  trustHost: true,
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        try {
          const user = await getDb().user.findUnique({
            where: { email: credentials.email as string },
          });
          if (!user || !user.password) return null;
          const { compare } = await import("bcryptjs");
          const valid = await compare(credentials.password as string, user.password);
          if (!valid) return null;
          return { id: user.id, email: user.email, name: user.name, image: user.image };
        } catch {
          return null;
        }
      },
    }),
  ],
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    async session({ session, token }) {
      if (token?.id) session.user.id = token.id as string;
      return session;
    },
  },
}));

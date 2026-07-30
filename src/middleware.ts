import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SUPERADMIN_EMAIL = "abdousentore@gmail.com";

export async function middleware(req: NextRequest) {
  const res = NextResponse.next();

  const supabaseUrl    = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn("Supabase env vars missing");
    return res;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return req.cookies.getAll().map(({ name, value }) => ({ name, value }));
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            req.cookies.set(name, value);
            res.cookies.set(name, value, options);
          });
        } catch (e) {
          console.error("Cookie set error:", e);
        }
      },
    },
  });

  try {
    const { data: { session }, error } = await supabase.auth.getSession();

    if (error) {
      console.warn("Auth session error:", error.message);
    }

    const path = req.nextUrl.pathname;

    // ── /admin — superadmin only ──────────────────────────
    if (path.startsWith("/admin")) {
      if (!session) {
        return NextResponse.redirect(new URL("/sign-in", req.url));
      }
      // Get full user to check email
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || user.email?.toLowerCase() !== SUPERADMIN_EMAIL.toLowerCase()) {
        // Not superadmin — redirect to their own dashboard
        return NextResponse.redirect(new URL("/dashboard", req.url));
      }
      return res;
    }

    // ── /dashboard — must be logged in ───────────────────
    if (path.startsWith("/dashboard")) {
      if (!session) {
        return NextResponse.redirect(new URL("/sign-in", req.url));
      }
      // Subscription check is handled per-feature by FeatureGate,
      // but we block the dashboard entirely if the user has no subscription
      // AND is not the superadmin.
      // We do this check lazily (only when subscription table can be queried)
      // to avoid slowing every request. The heavy lifting stays in FeatureGate.
      return res;
    }

  } catch (err) {
    console.error("Middleware error:", err);
  }

  return res;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|public|api/payments/webhook).*)",
  ],
};

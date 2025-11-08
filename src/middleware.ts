import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
  const res = NextResponse.next();

  // Check if environment variables are available
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // If environment variables are missing, return early to avoid errors
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn("Supabase URL or Anon Key missing in environment variables");
    return res;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return req.cookies.getAll().map(({ name, value }) => ({
          name,
          value,
        }));
      },
      setAll(cookiesToSet) {
        // Only set cookies if response headers haven't been sent
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            req.cookies.set(name, value);
            res.cookies.set(name, value, options);
          });
        } catch (error) {
          console.error("Error setting cookies:", error);
        }
      },
    },
  });

  try {
    // Refresh session if expired - required for Server Components
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error) {
      // Auth session error handling without console.error
      console.warn("Auth session error in middleware:", error.message);
    }

    // Check if trying to access protected routes
    if (req.nextUrl.pathname.startsWith("/dashboard")) {
      // If no session, redirect to login
      if (!session) {
        console.log("No session found, redirecting to login");
        return NextResponse.redirect(new URL("/sign-in", req.url));
      }

      // Additional check for subscription could be added here if needed
      // This would require fetching subscription data from Supabase
    }
  } catch (error) {
    console.error("Error in middleware session handling:", error);
  }

  return res;
}

// Ensure the middleware is only called for relevant paths
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public (public files)
     * - api/polar/webhook (webhook endpoints)
     */
    "/((?!_next/static|_next/image|favicon.ico|public|api/payments/webhook).*)",
  ],
};

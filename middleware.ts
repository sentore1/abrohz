import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
  // Redirect non-www to www
  const host = req.headers.get('host') || '';
  if (host === 'fourdna.com') {
    return NextResponse.redirect(`https://www.fourdna.com${req.nextUrl.pathname}${req.nextUrl.search}`, 301);
  }

  let response = NextResponse.next({
    request: {
      headers: req.headers,
    },
  });

  // Check if environment variables are available
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // If environment variables are missing, return early to avoid errors
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn("Supabase URL or Anon Key missing in environment variables");
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return req.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  try {
    // Refresh session if expired - required for Server Components
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) {
      console.warn("Auth error in middleware:", error.message);
    }

    // Check if user is blocked
    if (user) {
      const { data: userData } = await supabase
        .from("users")
        .select("is_blocked")
        .eq("id", user.id)
        .single();

      if (userData?.is_blocked) {
        // Sign out blocked user
        await supabase.auth.signOut();
        return NextResponse.redirect(new URL("/sign-in?blocked=true", req.url));
      }
    }

    // Check if trying to access protected routes
    if (req.nextUrl.pathname.startsWith("/dashboard")) {
      // If no user, redirect to login
      if (!user) {
        console.log("No user found, redirecting to login");
        return NextResponse.redirect(new URL("/sign-in", req.url));
      }
    }

    // Check if trying to access admin routes
    if (req.nextUrl.pathname.startsWith("/admin")) {
      if (!user) {
        return NextResponse.redirect(new URL("/sign-in", req.url));
      }

      // Check if user is superadmin
      const { data: userData } = await supabase
        .from("users")
        .select("is_superadmin")
        .eq("id", user.id)
        .single();

      if (!userData?.is_superadmin) {
        return NextResponse.redirect(new URL("/dashboard", req.url));
      }
    }

    // If user is on auth pages but already logged in, redirect to dashboard
    if (
      (req.nextUrl.pathname.startsWith("/sign-in") ||
        req.nextUrl.pathname.startsWith("/sign-up")) &&
      user
    ) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
  } catch (error) {
    console.error("Error in middleware:", error);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public (public files)
     * - api routes
     */
    "/((?!_next/static|_next/image|favicon.ico|public|api).*)",
  ],
};

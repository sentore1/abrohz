import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

export async function createClient(request?: NextRequest | any) {
  // Create a response object whether we have a request or not
  const response = request
    ? NextResponse.next({
        request: {
          headers: request.headers,
        },
      })
    : new NextResponse();

  const cookieStore = {
    get: (name: string) => request?.cookies?.get(name)?.value,
    set: (name: string, value: string, options: CookieOptions) => {
      if (response) {
        response.cookies.set({
          name,
          value,
          ...options,
        });
      }
    },
    remove: (name: string, options: CookieOptions) => {
      if (response) {
        response.cookies.set({
          name,
          value: "",
          ...options,
        });
      }
    },
  };

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: cookieStore,
    },
  );

  return { supabase, response };
}

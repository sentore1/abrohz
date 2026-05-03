import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const redirect_to = requestUrl.searchParams.get("redirect_to");

  console.log('Auth callback - Code received:', code ? 'Yes' : 'No');

  if (code) {
    try {
      const supabase = await createClient();
      
      console.log('Exchanging code for session...');
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      
      if (error) {
        console.error('Error exchanging code for session:', error);
        return NextResponse.redirect(new URL(`/sign-in?error=${encodeURIComponent(error.message)}`, requestUrl.origin));
      }

      if (data.session) {
        console.log('Session created successfully! User:', data.user?.email);
        // URL to redirect to after sign in process completes
        const redirectTo = redirect_to || "/dashboard";
        return NextResponse.redirect(new URL(redirectTo, requestUrl.origin));
      } else {
        console.error('No session returned after code exchange');
        return NextResponse.redirect(new URL('/sign-in?error=no_session', requestUrl.origin));
      }
    } catch (error: any) {
      console.error('Exception in auth callback:', error);
      return NextResponse.redirect(new URL(`/sign-in?error=${encodeURIComponent(error.message)}`, requestUrl.origin));
    }
  }

  console.error('No code provided in callback URL');
  // No code provided, redirect to sign-in
  return NextResponse.redirect(new URL('/sign-in?error=no_code', requestUrl.origin));
}

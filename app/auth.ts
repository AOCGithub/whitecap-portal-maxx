import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export const live = process.env.NODE_ENV === "production";
export const cookieName = live ? "__Host-maxx" : "maxx-dev";
export const demo = !live && process.env.MAXX_LOCAL_DEMO === "1";
export function provider(token?: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || (!demo && !key.startsWith("sb_publishable_")))
    return null;
  if (
    demo
      ? !/^http:\/\/127\.0\.0\.1:\d+$/.test(url)
      : url !== "https://xztkviobtqznxooakqiz.supabase.co"
  )
    return null;
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(8000),
        }),
      headers: token ? { Authorization: "Bearer " + token } : {},
    },
  });
}
export async function identity(token: string) {
  const api = provider(token);
  if (!api) return null;
  const {
    data: { user },
    error,
  } = await api.auth.getUser(token);
  if (
    error ||
    !user?.email_confirmed_at ||
    user.is_anonymous ||
    user.factors?.some((f) => f.status === "verified")
  )
    return null;
  // Never trust client metadata for either organization or role. Ambiguous accounts fail closed.
  const { data, error: denied } = await api
    .schema("maxx")
    .from("memberships")
    .select("org_id,kind,display_name")
    .eq("user_id", user.id)
    .eq("active", true)
    .limit(2);
  if (denied || data?.length !== 1) return null;
  const m = data[0];
  if (!["client", "employee"].includes(m.kind)) return null;
  return {
    employee: m.kind === "employee",
    person: m.display_name as string,
    org: m.org_id as string,
  };
}
export async function currentUser() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  try {
    return await identity(token);
  } catch {
    return null;
  }
}

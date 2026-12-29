"use server";
import { currentUser } from "./auth";
import { answerFor } from "./guide.mjs";
import * as store from "./persistent";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { loadWorkspace, cookieName, identity, provider, live } from "./auth";

async function sameOrigin() {
  const h = await headers();
  const origin = h.get("origin");
  return !!origin && origin === (live ? "https://" : "http://") + h.get("host");
}
export async function signIn(_: string, form: FormData) {
  const denied =
    "Sign-in unsuccessful. Check your credentials or contact Whitecap for access.";
  if (!(await sameOrigin())) return denied;
  const email = form.get("email"),
    password = form.get("password");
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    email.length > 254 ||
    !password ||
    password.length > 1024
  )
    return denied;
  try {
    let token: string;
    if (store.persistent) {
      const value = await store.start(email, password);
      if (!value) return denied;
      token = value;
    } else {
      const api = provider();
      if (!api) return "Sign-in is not configured.";
      const {
        data: { session },
        error,
      } = await api.auth.signInWithPassword({ email: email.trim(), password });
      if (error || !session) return denied;
      if (!(await identity(session.access_token))) {
        await api.auth.signOut({ scope: "local" });
        return denied;
      }
      token = session.access_token;
    }
    const jar = await cookies();
    jar.set(cookieName, token, {
      httpOnly: true,
      secure: live,
      sameSite: "lax",
      path: "/",
      maxAge: 1800,
    });
  } catch {
    return denied;
  }
  redirect("/");
}
export async function signOut() {
  if (!(await sameOrigin())) return;
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  jar.set(cookieName, "", {
    httpOnly: true,
    secure: live,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  if (token) {
    try {
      if (store.persistent) await store.end(token);
      else await provider()?.auth.admin.signOut(token, "local");
    } catch {
      /* Cookie was cleared even when offline. */
    }
  }
  redirect("/");
}

import type { Command } from "./model";
export async function submit(actor: string, command: Command) {
  if (!(await sameOrigin())) return null;
  try {
    return await loadWorkspace(actor, command);
  } catch {
    return null;
  }
}

export async function askCap(actor: string, question: string) {
  if (
    !(await sameOrigin()) ||
    typeof actor !== "string" ||
    !actor ||
    typeof question !== "string" ||
    !question.trim() ||
    question.length > 180
  )
    return null;
  try {
    const user = await currentUser();
    if (!user || user.actor !== actor) return null;
    const { resources, tasks, seats, contact } = await loadWorkspace(
      user.actor,
    );
    return answerFor(question, user.employee, {
      resources: resources.filter((r) => r.cap_allowed),
      tasks,
      seats,
      contact,
    });
  } catch {
    return null;
  }
}

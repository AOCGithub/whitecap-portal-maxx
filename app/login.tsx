"use client";
import { useActionState, useState, useEffect } from "react";
import { ArrowRight, LockKeyhole, Pause, Play } from "lucide-react";
import { Ocean } from "./ocean";
import { Mark } from "./mark";
import { signIn } from "./actions";
export default function Login({
  demo,
  configured,
}: {
  demo: boolean;
  configured: boolean;
}) {
  const [error, action, pending] = useActionState(signIn, "");
  // Mount inputs after hydration so password-manager icons cannot change SSR markup.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [moving, setMoving] = useState(true);
  return (
    <main className="gate">
      <div className="brand">
        <Mark />
        Whitecap<span>Teams</span>
      </div>
      <button
        className="motion"
        aria-label={moving ? "Pause animation" : "Resume animation"}
        onClick={() => setMoving(!moving)}
      >
        {moving ? <Pause /> : <Play />}
      </button>
      <Ocean moving={moving} />
      <section className="card">
        <label>{demo ? "Local demo" : "Team portal"}</label>
        <h1>Welcome back</h1>
        <p>Sign in to your Whitecap workspace.</p>
        {ready ? (
          <form action={action}>
            <label>
              Email address
              <input
                name="email"
                required
                type="email"
                autoComplete="username"
                maxLength={254}
                placeholder="you@company.com"
              />
            </label>
            <label>
              Password
              <input
                name="password"
                required
                type="password"
                maxLength={1024}
                autoComplete="current-password"
                placeholder="Enter your password"
              />
            </label>
            <button className="primary" disabled={pending || !configured}>
              {pending ? "Signing in…" : "Sign in"}
              <ArrowRight />
            </button>
            <div role="alert">
              {configured
                ? error
                : "Sign-in is not configured. Run npm run demo for the local preview."}
            </div>
          </form>
        ) : (
          <div role="status" style={{ minHeight: 265 }}>
            Preparing sign-in…
          </div>
        )}
        <p>
          <LockKeyhole size={16} />
          {demo
            ? "Use the temporary accounts printed in your terminal."
            : "Access is available to invited members only."}
        </p>
      </section>
    </main>
  );
}

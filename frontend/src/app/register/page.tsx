"use client";

import Link from "next/link";
import AuthPanel from "@/app/components/AuthPanel";
import DemoLogin from "@/app/components/DemoLogin";
import { useEffect, useState } from "react";
import { postJSON } from "@/lib/api";
import { afterLoginPath, saveTokens, isLoggedIn } from "@/lib/auth";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const r = useRouter();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoPending, setDemoPending] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (isLoggedIn()) r.replace(afterLoginPath());
  }, [r]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading || demoPending) return;
    setLoading(true);
    setErr("");
    try {
      const res = await postJSON<{ accessToken: string; refreshToken: string }>(
        "/api/auth/register",
        { email, password, displayName }
      );
      saveTokens(res.accessToken, res.refreshToken);
      r.push(afterLoginPath());
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthPanel title="Create your account" intro="Then add your first title.">
      <form onSubmit={submit} className="space-y-4">
        <label className="field">
          Display name
          <input className="input mt-1.5 font-normal" autoComplete="nickname" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
        </label>
        <label className="field">
          Email
          <input className="input mt-1.5 font-normal" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="field">
          Password
          <input className="input mt-1.5 font-normal" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} maxLength={72} aria-describedby="password-help" required />
        </label>
        <p id="password-help" className="!mt-1.5 text-[0.9375rem] text-ink-2">At least 8 characters.</p>
        {err && <p role="alert" className="error-note">{err}</p>}
        <button className="btn w-full" disabled={loading || demoPending} type="submit">{loading ? "Creating…" : "Create account"}</button>
      </form>
      <p className="mt-5 text-ink-2">Already have an account? <Link href="/login" className="link">Log in</Link></p>

      <div className="mt-7 border-t pt-6">
        <p className="mb-3 text-ink-2"><span className="font-semibold text-ink">Just browsing?</span> The demo opens a sample library with reviews and friends.</p>
        <DemoLogin
          className="btn-outline w-full"
          disabled={loading}
          onPendingChange={(pending) => {
            setDemoPending(pending);
            if (pending) setErr("");
          }}
        />
      </div>
    </AuthPanel>
  );
}

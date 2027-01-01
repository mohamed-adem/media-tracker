"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { postJSON, type AuthResponse } from "@/lib/api";
import { afterLoginPath, DEMO_EMAIL, saveTokens } from "@/lib/auth";

type Props = {
  className: string;
  disabled?: boolean;
  onPendingChange?: (pending: boolean) => void;
};

export default function DemoLogin({ className, disabled, onPendingChange }: Props) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "pending" | "slow" | "failed">("idle");
  const request = useRef<AbortController | null>(null);
  const pending = state === "pending" || state === "slow";

  useEffect(() => () => request.current?.abort(), []);

  async function startDemo() {
    if (disabled || pending) return;
    const controller = new AbortController();
    request.current = controller;
    setState("pending");
    onPendingChange?.(true);
    const slow = setTimeout(() => setState("slow"), 4000);
    const timeout = setTimeout(() => controller.abort(), 90000);
    try {
      const result = await postJSON<AuthResponse>(
        "/api/auth/login",
        { email: DEMO_EMAIL, password: "DemoUserPass123!" },
        { init: { signal: controller.signal } }
      );
      if (!result.accessToken || !result.refreshToken || controller.signal.aborted) {
        throw new Error("Demo sign-in failed");
      }
      saveTokens(result.accessToken, result.refreshToken);
      router.push(afterLoginPath());
    } catch {
      setState("failed");
      onPendingChange?.(false);
    } finally {
      clearTimeout(slow);
      clearTimeout(timeout);
      request.current = null;
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={startDemo} disabled={disabled || pending}>
        {pending ? "Opening demo…" : state === "failed" ? "Retry demo" : "Try the demo"}
      </button>
      {state === "slow" && (
        <p role="status" className="mt-2 w-full text-sm text-text-secondary">
          Still connecting. If the server was idle, startup can take about a minute.
        </p>
      )}
      {state === "failed" && (
        <p role="alert" className="mt-2 w-full text-sm text-danger">
          We couldn’t open the sample library. Please try again.
        </p>
      )}
    </>
  );
}

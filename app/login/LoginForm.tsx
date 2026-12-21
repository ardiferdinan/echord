"use client";
import Link from "next/link";
import { use, useActionState } from "react";
import { Mark } from "@/components/icons";
import { login } from "./actions";

export function LoginForm({ next, reset }: { next: Promise<string>; reset: Promise<boolean> }) {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="w-full max-w-sm rounded-lg bg-panel px-8 py-10 text-center shadow-2xl shadow-black/60 sm:px-12">
      <Mark tile className="mx-auto size-14" />
      <h1 className="mt-6 text-3xl font-black tracking-[-0.03em]">Masuk ke Echord</h1>
      <p className="mt-2 text-sm text-muted">Perpustakaan chord pribadi.</p>
      <input type="hidden" name="next" value={use(next)} />
      {use(reset) && <p className="mt-6 rounded-lg bg-accent-soft p-3 text-left text-sm" role="status">Password baru tersimpan. Silakan masuk.</p>}
      <label className="mt-8 block text-left text-sm font-bold" htmlFor="login">Email atau username</label>
      <input id="login" name="login" required autoFocus type="text" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} className="input mt-2" />
      <span className="mt-4 flex items-baseline justify-between">
        <label className="text-sm font-bold" htmlFor="password">Password</label>
        <Link href="/login/lupa" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">Lupa password?</Link>
      </span>
      <input id="password" type="password" name="password" required autoComplete="current-password" className="input mt-2" />
      {error && <p className="mt-3 text-left text-sm text-hot" role="alert">{error}</p>}
      <button disabled={pending} className="btn btn-primary mt-6 h-12 w-full text-base sm:h-12">{pending ? "Masuk…" : "Masuk"}</button>
    </form>
  );
}

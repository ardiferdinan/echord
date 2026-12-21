"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Mark } from "@/components/icons";
import { forgotPassword, setNewPassword } from "./actions";

const card = "w-full max-w-sm rounded-lg bg-panel px-8 py-10 text-center shadow-2xl shadow-black/60 sm:px-12";
const back = <Link href="/login" className="mt-6 inline-block text-sm text-muted underline-offset-4 hover:text-ink hover:underline">Kembali ke halaman masuk</Link>;

export function ForgotForm() {
  const [r, action, pending] = useActionState(forgotPassword, null);
  return (
    <form action={action} className={card}>
      <Mark tile className="mx-auto size-14" />
      <h1 className="mt-6 text-3xl font-black tracking-[-0.03em]">Lupa password</h1>
      <p className="mt-2 text-sm text-muted">Masukkan email akunmu. Kami kirim link untuk membuat password baru.</p>
      {r?.ok ? (
        <p className="mt-8 rounded-lg bg-accent-soft p-4 text-left text-sm" role="status">{r.ok}</p>
      ) : (
        <>
          <label className="mt-8 block text-left text-sm font-bold" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" defaultValue={r?.email} required autoFocus autoComplete="email" autoCapitalize="none" spellCheck={false} className="input mt-2 w-full" />
          {r?.error && <p className="mt-3 text-left text-sm text-hot" role="alert">{r.error}</p>}
          <button disabled={pending} className="btn btn-primary mt-6 h-12 w-full text-base sm:h-12">{pending ? "Mengirim…" : "Kirim link reset"}</button>
        </>
      )}
      {back}
    </form>
  );
}

export function NewPasswordForm({ token }: { token: string }) {
  const [r, action, pending] = useActionState(setNewPassword, null);
  return (
    <form action={action} className={card}>
      <Mark tile className="mx-auto size-14" />
      <h1 className="mt-6 text-3xl font-black tracking-[-0.03em]">Password baru</h1>
      <input type="hidden" name="token" value={token} />
      <label className="mt-8 block text-left text-sm font-bold" htmlFor="password">Password baru</label>
      <input id="password" name="password" type="password" required minLength={8} autoFocus autoComplete="new-password" className="input mt-2 w-full" />
      <label className="mt-4 block text-left text-sm font-bold" htmlFor="again">Ulangi password</label>
      <input id="again" name="again" type="password" required minLength={8} autoComplete="new-password" className="input mt-2 w-full" />
      <p className="mt-2 text-left text-xs text-muted">Minimal 8 karakter.</p>
      {r?.error && <p className="mt-3 text-left text-sm text-hot" role="alert">{r.error}</p>}
      <button disabled={pending} className="btn btn-primary mt-6 h-12 w-full text-base sm:h-12">{pending ? "Menyimpan…" : "Simpan password"}</button>
      {back}
    </form>
  );
}

export function ExpiredLink() {
  return (
    <div className={card}>
      <Mark tile className="mx-auto size-14" />
      <h1 className="mt-6 text-3xl font-black tracking-[-0.03em]">Link tidak berlaku</h1>
      <p className="mt-2 text-sm text-muted">Link reset sudah kedaluwarsa atau sudah dipakai.</p>
      <Link href="/login/lupa" className="btn btn-primary mt-8 h-12 w-full text-base sm:h-12">Minta link baru</Link>
      {back}
    </div>
  );
}

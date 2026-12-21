// Forgotten password: a one-time link by email (Resend), valid 30 minutes. Only the token's sha256 is stored.
import { createHash, randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { checkPassword, findLogin, setPassword } from "./users";

const db = () => neon(process.env.DATABASE_URL!);
const sha = (t: string) => createHash("sha256").update(t).digest("hex");
const MINUTES = 30;

async function ensureTable() {
  await db()`create table if not exists password_resets (
    token_hash text primary key, user_id int not null references users(id) on delete cascade,
    created_at timestamptz not null default now(), expires_at timestamptz not null)`;
}

/** Links point at the production domain, never at a Host header someone could forge. */
const appUrl = () =>
  process.env.APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

/**
 * Sends a reset link if the email belongs to an account. Says nothing about whether it does (the caller shows
 * the same message either way). At most one email per account per minute.
 */
export async function requestReset(email: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("Pengiriman email belum diatur (RESEND_API_KEY).");
  const u = await findLogin(email);
  if (!u?.email || u.email !== email.trim().toLowerCase()) return;
  await ensureTable();
  const recent = await db()`select 1 from password_resets where user_id = ${u.id} and created_at > now() - interval '1 minute'`;
  if (recent.length) return;
  const token = randomBytes(32).toString("base64url");
  await db()`delete from password_resets where user_id = ${u.id}`;
  await db()`insert into password_resets (token_hash, user_id, expires_at)
    values (${sha(token)}, ${u.id}, now() + make_interval(mins => ${MINUTES}))`;

  const link = `${appUrl()}/login/reset?token=${token}`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "Echord <onboarding@resend.dev>",
      to: [u.email],
      subject: "Reset password Echord",
      text: `Halo ${u.username},\n\nBuka link ini untuk membuat password baru (berlaku ${MINUTES} menit, sekali pakai):\n${link}\n\nKalau kamu tidak meminta reset, abaikan email ini. Password lama tetap berlaku.`,
      html: `<div style="font-family:system-ui,sans-serif;max-width:480px;line-height:1.5;color:#111">
        <h2 style="margin:0 0 12px">Reset password Echord</h2>
        <p>Halo <b>${u.username}</b>, klik tombol di bawah untuk membuat password baru. Link berlaku ${MINUTES} menit dan hanya bisa dipakai sekali.</p>
        <p style="margin:24px 0"><a href="${link}" style="background:#1ed760;color:#000;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700">Buat password baru</a></p>
        <p style="font-size:13px;color:#555">Kalau kamu tidak meminta reset, abaikan email ini. Password lama tetap berlaku.</p></div>`,
    }),
  });
  if (!res.ok) {
    // Resend's reason (unverified domain, bad sender…) says nothing about accounts, so show it to fix the setup
    const why = ((await res.json().catch(() => ({}))) as { message?: string }).message;
    console.error("resend", res.status, why);
    throw new Error(`Email gagal dikirim${why ? `: ${why}` : ". Coba lagi nanti."}`);
  }
}

/** The account a still-valid token belongs to, or null. */
export async function resetUser(token: string): Promise<number | null> {
  if (!/^[\w-]{43}$/.test(token)) return null;
  await ensureTable();
  const r = (await db()`select user_id from password_resets where token_hash = ${sha(token)} and expires_at > now()`) as { user_id: number }[];
  return r[0]?.user_id ?? null;
}

/** Sets the new password and uses up every link of that account. */
export async function finishReset(token: string, password: string) {
  checkPassword(password);
  const id = await resetUser(token);
  if (id === null) throw new Error("Link reset sudah kedaluwarsa atau sudah dipakai. Minta link baru.");
  await setPassword(id, password);
  await db()`delete from password_resets where user_id = ${id}`;
}

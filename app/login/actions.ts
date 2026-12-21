"use server";
import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION, SESSION_DAYS, sessionToken } from "@/lib/auth";
import { finishReset, requestReset } from "@/lib/reset";
import { createUser, ensureTables, usernameFor, findLogin, userCount, verifyPassword } from "@/lib/users";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function login(prev: string | null, form: FormData): Promise<string | null> {
  let next: string;
  try {
    const r = await signIn(form);
    if (typeof r === "string") return r;
    next = r.next;
  } catch (e) {
    console.error("login failed", e);
    return `Login gagal di server: ${(e as Error).message}`; // shown in the form, so a problem can be reported
  }
  redirect(next); // outside try: redirect works by throwing
}

async function signIn(form: FormData): Promise<string | { next: string }> {
  const id = String(form.get("login") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!id || !password) return "Isi email dan password.";
  // creating the tables is only needed once; if it fails but they exist, the queries below still work
  await ensureTables().catch((e) => console.error("ensureTables", e));

  let userId: number;
  if ((await userCount()) === 0) {
    // first run: ADMIN_PASSWORD creates the super admin with the username (or email) typed here
    const pw = process.env.ADMIN_PASSWORD;
    if (!pw) return "ADMIN_PASSWORD belum di-set di server.";
    if (!same(password, pw)) return "Belum ada akun. Masuk pertama kali memakai ADMIN_PASSWORD untuk membuat akun super admin.";
    const email = id.includes("@") ? id.toLowerCase() : null;
    const username = email ? await usernameFor(email) : id.toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 32) || "admin";
    try {
      userId = await createUser({ username, email, password, role: "superadmin" });
    } catch (e) {
      return (e as Error).message;
    }
  } else {
    const u = await findLogin(id);
    if (!u || !(await verifyPassword(password, u.password_hash))) return "Email atau password salah.";
    userId = u.id;
  }

  (await cookies()).set(SESSION, await sessionToken(userId), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * SESSION_DAYS,
  });
  const next = String(form.get("next") ?? "/");
  return { next: next.startsWith("/") && !next.startsWith("//") ? next : "/" };
}

export async function logout() {
  (await cookies()).delete(SESSION);
  redirect("/login");
}

type Note = { ok?: string; error?: string; email?: string } | null;

export async function forgotPassword(_: Note, form: FormData): Promise<Note> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Isi email yang valid.", email };
  try {
    await requestReset(email);
  } catch (e) {
    return { error: (e as Error).message, email };
  }
  return { ok: `Kalau ${email} terdaftar, link reset sudah dikirim. Cek inbox atau folder spam. Link berlaku 30 menit.` };
}

export async function setNewPassword(_: Note, form: FormData): Promise<Note> {
  const password = String(form.get("password") ?? "");
  if (password !== String(form.get("again") ?? "")) return { error: "Kedua password tidak sama." };
  try {
    await finishReset(String(form.get("token") ?? ""), password);
  } catch (e) {
    return { error: (e as Error).message };
  }
  redirect("/login?reset=1");
}

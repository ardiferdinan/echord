"use client";
import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@/lib/users";
import { ConfirmButton } from "@/components/ConfirmButton";
import { CheckCircleIcon, CopyIcon, TrashIcon } from "@/components/icons";
import { addUser, removeUser, resetPassword } from "./actions";

type Cred = { login: string; password: string };
type Res = { ok?: string; error?: string; v?: { email: string }; cred?: Cred } | null;

/** 12 characters without look-alikes (0/O, 1/l/I), easy to read out or type from a message. */
const randomPassword = () => {
  const abc = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => abc[n % abc.length]).join("");
};

const failed: string = "Gagal terhubung ke server. Muat ulang halaman lalu coba lagi.";

export function UsersAdmin({ users, meId }: { users: User[]; meId: number }) {
  const router = useRouter();
  const [pw, setPw] = useState("");
  // a failed request (offline, or a tab left open across a deploy) must still say something, and an error
  // keeps what was typed (React clears the form after every action)
  const [r, action, pending] = useActionState(async (prev: Res, f: FormData): Promise<Res> => {
    const v = { email: String(f.get("email") ?? "").trim().toLowerCase() };
    try {
      const res = await addUser(null, f);
      if (!res?.error) setPw("");
      return res?.error ? { ...res, v } : { ...res, cred: { login: v.email, password: String(f.get("password")) } };
    } catch {
      return { error: failed, v };
    }
  }, null);
  const members = users.filter((u) => u.role !== "superadmin").length;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section aria-labelledby="all" className="min-w-0">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 id="all" className="text-xl font-bold">Semua akun</h2>
          <span className="text-sm text-muted">{users.length} akun · {members} member</span>
        </div>
        <ul className="overflow-hidden rounded-xl bg-card">
          {users.map((u) => (
            <UserRow key={u.id} u={u} me={u.id === meId} onChanged={() => router.refresh()} />
          ))}
        </ul>
        {members === 0 && (
          <p className="mt-4 rounded-xl border border-dashed border-line p-5 text-sm text-muted">
            Belum ada akun lain. Buat akun untuk anggota tim, lalu kirimkan email dan password awalnya. Setlist tiap akun terpisah.
          </p>
        )}
      </section>

      <form action={action} className="grid gap-4 rounded-xl bg-card p-5 lg:sticky lg:top-20">
        <div>
          <h2 className="text-xl font-bold">Buat akun baru</h2>
          <p className="mt-1 text-sm text-muted">Akun baru menjadi member: bisa membuat setlist sendiri, tidak bisa mengubah lagu.</p>
        </div>

        <Field label="Email" hint="Dipakai pemiliknya untuk masuk.">
          <input name="email" type="email" required defaultValue={r?.v?.email} placeholder="nama@email.com" autoCapitalize="none" autoComplete="off" spellCheck={false} className="input w-full" />
        </Field>
        <Field label="Password awal" hint="Minimal 8 karakter. Pemiliknya bisa menggantinya di Akun saya.">
          <span className="flex gap-2">
            <input name="password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={8} placeholder="min. 8 karakter" autoComplete="off" spellCheck={false} className="input w-full min-w-0 font-mono" />
            <button type="button" className="btn shrink-0 px-4" title="Buat password acak" onClick={() => setPw(randomPassword())}>Acak</button>
          </span>
        </Field>

        {r?.error && <p className="rounded-lg bg-hot-soft px-3 py-2 text-sm text-hot" role="alert">{r.error}</p>}
        <button disabled={pending} className="btn btn-primary w-full">{pending ? "Membuat…" : "Buat akun"}</button>
        {r?.cred && <CredCard title="Akun dibuat" cred={r.cred} />}
      </form>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label className="grid gap-1.5">
        <span className="text-sm font-semibold">{label}</span>
        {children}
      </label>
      <span className="text-xs text-muted">{hint}</span>
    </div>
  );
}

/** What to send the account's owner, with one tap to copy it. */
function CredCard({ title, cred }: { title: string; cred: Cred }) {
  const [copied, setCopied] = useState(false);
  const text = `Login Echord\n${cred.login.includes("@") ? "Email" : "Username"}: ${cred.login}\nPassword: ${cred.password}\n${location.origin}/login`;
  return (
    <div className="grid gap-3 rounded-lg bg-accent-soft p-4 ring-1 ring-accent/30" role="status">
      <p className="flex items-center gap-2 font-semibold"><CheckCircleIcon className="size-5 shrink-0" />{title}</p>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
        <dt className="text-muted">{cred.login.includes("@") ? "Email" : "Username"}</dt><dd className="truncate font-mono">{cred.login}</dd>
        <dt className="text-muted">Password</dt><dd className="truncate font-mono">{cred.password}</dd>
      </dl>
      <button type="button" className="btn h-9 w-fit gap-2 px-4 text-sm sm:h-9" onClick={async () => { await navigator.clipboard.writeText(text).catch(() => {}); setCopied(true); }}>
        <CopyIcon className="size-4" />{copied ? "Tersalin" : "Salin untuk dikirim"}
      </button>
    </div>
  );
}

const joined = (d: string) => new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

function UserRow({ u, me, onChanged }: { u: User; me: boolean; onChanged: () => void }) {
  const [pw, setPw] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; error?: string; cred?: Cred } | null>(null);
  const admin = u.role === "superadmin";
  const name = u.email ?? u.username;

  const save = async () => {
    setBusy(true);
    const r = await resetPassword(u.id, pw ?? "").catch((): Res => ({ error: failed }));
    setBusy(false);
    if (r?.ok) {
      setMsg({ cred: { login: name, password: pw ?? "" } });
      setPw(null);
    } else setMsg(r);
  };

  return (
    <li className="border-b border-line p-4 last:border-b-0">
      <div className="flex items-center gap-3">
        <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-full text-base font-black uppercase ${admin ? "bg-accent text-black" : "bg-surface-2 text-ink"}`}>{u.username[0]}</span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate font-semibold">{name}</span>
            {me && <span className="shrink-0 text-xs text-muted">(kamu)</span>}
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${admin ? "bg-accent-soft text-accent" : "bg-white/10 text-muted"}`}>{admin ? "Super admin" : "Member"}</span>
          </span>
          <span className="block truncate text-xs text-muted">{u.email ? `@${u.username} · ` : ""}sejak {joined(u.created_at)}</span>
        </span>
        {!me && pw === null && (
          <button className="btn h-9 shrink-0 px-3 text-xs sm:h-9" onClick={() => { setPw(randomPassword()); setMsg(null); }}>
            <span className="sm:hidden">Reset</span><span className="max-sm:hidden">Reset password</span>
          </button>
        )}
        {!me && !admin && (
          <ConfirmButton
            label={`Hapus akun ${name}`}
            className="btn h-9 shrink-0 px-2.5 text-xs text-hot hover:border-hot sm:h-9"
            armedClassName="!border-hot !bg-hot !px-3 !text-black"
            confirmLabel="Hapus?"
            onConfirm={async () => { const r = await removeUser(u.id).catch((): Res => ({ error: failed })); setMsg(r); if (r?.ok) onChanged(); }}
          >
            <TrashIcon className="size-4" />
          </ConfirmButton>
        )}
      </div>

      {pw !== null && (
        <div className="mt-3 grid gap-2 rounded-lg bg-white/5 p-3 sm:ml-13">
          <label className="text-xs font-semibold" htmlFor={`pw-${u.id}`}>Password baru untuk {name}</label>
          <div className="flex flex-wrap gap-2">
            <input id={`pw-${u.id}`} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="off" spellCheck={false} className="input h-9 min-w-0 flex-1 font-mono text-sm sm:h-9" />
            <button type="button" className="btn h-9 px-3 text-xs sm:h-9" title="Buat password acak" onClick={() => setPw(randomPassword())}>Acak</button>
            <button disabled={busy || pw.length < 8} className="btn btn-primary h-9 px-4 text-xs sm:h-9" onClick={save}>{busy ? "Menyimpan…" : "Simpan"}</button>
            <button className="btn h-9 border-transparent px-3 text-xs text-muted sm:h-9" onClick={() => setPw(null)}>Batal</button>
          </div>
          {pw.length < 8 && <p className="text-xs text-muted">Minimal 8 karakter.</p>}
        </div>
      )}
      {msg?.cred && <div className="mt-3 sm:ml-13"><CredCard title="Password direset" cred={msg.cred} /></div>}
      {msg?.error && <p className="mt-2 text-xs text-hot sm:ml-13" role="alert">{msg.error}</p>}
      {msg?.ok && <p className="mt-2 text-xs text-accent sm:ml-13" role="status">{msg.ok}</p>}
    </li>
  );
}

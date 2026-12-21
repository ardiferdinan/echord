"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";
import { cleanEmail, createUser, deleteUser, setPassword, usernameFor } from "@/lib/users";

type Result = { ok?: string; error?: string } | null;

export async function addUser(_: Result, form: FormData): Promise<Result> {
  try {
    await requireAdmin();
    // accounts are made from an email; the username is derived from it (login takes either)
    const email = cleanEmail(String(form.get("email") ?? ""));
    if (!email) return { error: "Email wajib diisi." };
    await createUser({ username: await usernameFor(email), email, password: String(form.get("password") ?? ""), role: "member" });
    revalidatePath("/admin/users");
    return { ok: `Akun ${email} dibuat.` };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function resetPassword(id: number, password: string): Promise<Result> {
  try {
    await requireAdmin();
    await setPassword(id, password);
    return { ok: "Password direset." };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function removeUser(id: number): Promise<Result> {
  try {
    const me = await requireAdmin();
    if (id === me.id) return { error: "Tidak bisa menghapus akun sendiri." };
    await deleteUser(id); // the super admin can never be deleted (lib/users.ts)
    revalidatePath("/admin/users");
    return { ok: "Akun dihapus." };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

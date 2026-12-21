import { Suspense } from "react";
import { resetUser } from "@/lib/reset";
import { ExpiredLink, NewPasswordForm } from "../ResetForms";

export const metadata = { title: "Password baru", referrer: "no-referrer" };

export default function Page({ searchParams }: PageProps<"/login/reset">) {
  return (
    <main id="content" className="grid min-h-svh place-items-center bg-gradient-to-b from-[#1e3a2a] to-app p-4">
      <Suspense>
        <Form token={searchParams.then((p) => (typeof p.token === "string" ? p.token : ""))} />
      </Suspense>
    </main>
  );
}

async function Form({ token }: { token: Promise<string> }) {
  const t = await token;
  return (await resetUser(t).catch(() => null)) === null ? <ExpiredLink /> : <NewPasswordForm token={t} />;
}

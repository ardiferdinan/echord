import { ForgotForm } from "../ResetForms";

export const metadata = { title: "Lupa password" };

export default function Page() {
  return (
    <main id="content" className="grid min-h-svh place-items-center bg-gradient-to-b from-[#1e3a2a] to-app p-4">
      <ForgotForm />
    </main>
  );
}

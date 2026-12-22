import { cookies } from "next/headers";
import { SESSION } from "@/lib/auth";

/** Sign out. A plain route, not a server action: a tab left open across a deploy still reaches it. */
export async function POST() {
  (await cookies()).delete(SESSION);
  return new Response(null, { status: 204 });
}

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_KEYS } from "@/lib/auth/cookies";
import { SystemRoleType, ROLE_DEFAULT_ROUTES } from "@/lib/constants/roles";

export default async function HomePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_KEYS.ACCESS_TOKEN)?.value;
  const role = cookieStore.get(COOKIE_KEYS.ROLE)?.value as
    | SystemRoleType
    | undefined;

  if (token && role) {
    const destination = ROLE_DEFAULT_ROUTES[role] || "/dashboard";
    redirect(destination);
  }

  redirect("/login");
}

import { atom } from "jotai";
import { UserProfile } from "@/types/auth";
import { SystemRoleType } from "@/lib/constants/roles";
import { getStoredUser, getStoredToken } from "@/lib/auth/session";

export interface AuthState {
  user: UserProfile | null;
  token: string | null;
  role: SystemRoleType | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const initialUser = typeof window !== "undefined" ? getStoredUser() : null;
const initialToken = typeof window !== "undefined" ? getStoredToken() : null;

export const authAtom = atom<AuthState>({
  user: initialUser,
  token: initialToken,
  role: initialUser?.role || null,
  isAuthenticated: Boolean(initialToken),
  isLoading: false,
});

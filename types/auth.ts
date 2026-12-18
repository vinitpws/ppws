import { SystemRoleType } from "@/lib/constants/roles";
import { DeviceType } from "@/lib/device/device-detector";

export interface UserNestedProfile {
  firstName?: string;
  middleName?: string | null;
  lastName?: string;
  displayName?: string;
  avatarUrl?: string;
  avatarPublicId?: string;
  dateOfBirth?: string;
  gender?: string;
  timezone?: string;
  locale?: string;
}

export interface UserVerification {
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  phoneVerified: boolean;
  phoneVerifiedAt: string | null;
}

export interface UserProfile {
  id: string;
  uuid?: string;
  email: string;
  phone?: string;
  status?: string;
  role: SystemRoleType;
  roles?: SystemRoleType[];
  user_roles?: string[];
  user_branches?: string[];
  user_branches_uuid?: string[];
  permissions?: string[];
  verification?: UserVerification;
  profile?: UserNestedProfile;
  first_name?: string;
  firstName?: string;
  middle_name?: string | null;
  last_name?: string;
  lastName?: string;
  display_name?: string;
  displayName?: string;
  avatar_url?: string;
  avatarUrl?: string;
  profile_picture_url?: string;
  profile_picture_uuid?: string;
  avatar_public_id?: string;
  initial_email?: string;
  initial_mobile?: string;
  office_email?: string;
  office_mobile?: string;
  emp_code?: string;
  designation?: string;
  department?: string;
  branch_id?: number;
  pws_branch_uuid?: string;
  leader_id?: number;
  leader_uuid?: string;
  date_of_birth?: string;
  gender?: "MALE" | "FEMALE" | "OTHER" | string;
  blood_group?: string;
  marital_status?: string;
  city?: string;
  state?: string;
  pincode?: string;
  timezone?: string;
  locale?: string;
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface LoginPayload {
  email: string;
  password: string;
  deviceName?: string;
  deviceType?: DeviceType;
}

export interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponseData {
  access_token?: string;
  refresh_token?: string;
  accessToken?: string;
  refreshToken?: string;
  expiresIn?: string;
  userId?: string;
  user: UserProfile | string;
}

export interface UserSession {
  id: string;
  deviceName: string;
  deviceType: string;
  ipAddress?: string;
  lastActiveAt: string;
  isCurrent?: boolean;
}

export interface UpdateProfilePayload {
  first_name?: string;
  last_name?: string;
  display_name?: string;
  phone?: string;
  avatar_url?: string;
  avatar_public_id?: string;
  date_of_birth?: string;
  gender?: "MALE" | "FEMALE" | "OTHER";
  timezone?: string;
  locale?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

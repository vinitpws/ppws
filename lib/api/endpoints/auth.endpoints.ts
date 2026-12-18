export const AUTH_ENDPOINTS = {
  LOGIN: "/auth/login",
  LOGOUT: "/auth/logout",
  REFRESH_TOKEN: "/auth/get_token",
  GETME: "/user/me",
  USERS: "/users",
  PROFILE: "/user",
  UPDATE_PASSWORD: "/user/change_password",
  FORGET_PASSWORD_OTP: "/user/forget_password",
  SUBMIT_NEW_PASSWORD: "/user/submit_otp",
  RISK_MANAGERS_DROPDOWN: "/user/risk_manager_list",
  PPLUSERLIST: "/user/ppl_list",
} as const;

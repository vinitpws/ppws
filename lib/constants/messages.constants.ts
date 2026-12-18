export const ERROR_MESSAGES = {
  AUTH: {
    INVALID_CREDENTIALS: "Invalid email or password. Please verify your credentials.",
    SESSION_EXPIRED: "Your session has expired. Please log in again to continue.",
    UNAUTHORIZED: "You must be logged in to access this portal.",
    ACCESS_DENIED: "You do not have permission to access this section.",
    ACCOUNT_LOCKED: "Your account is currently locked. Please contact support.",
    CUSTOMER_PORTAL_ONLY: "Customer accounts are not authorized to access the management portal.",
    PASSWORDS_DONT_MATCH: "Passwords do not match.",
    PASSWORD_RESET_FAILED: "Failed to reset password. The link may have expired.",
  },
  VALIDATION: {
    REQUIRED_FIELD: (field: string) => `${field} is required.`,
    INVALID_EMAIL: "Please enter a valid business email address.",
    PASSWORD_MIN_LENGTH: (min = 6) => `Password must be at least ${min} characters.`,
    PASSWORD_COMPLEXITY: "Password must contain a letter, number, and special character.",
    INVALID_PHONE: "Please enter a valid telephone number.",
    INVALID_NUMBER: "Please enter a valid number.",
  },
  API: {
    NETWORK_ERROR: "Unable to connect to the backend server. Please verify your connection.",
    SERVER_ERROR: "An internal server error occurred. Please try again shortly.",
    NOT_FOUND: "The requested resource could not be found.",
    RATE_LIMITED: "Too many attempts. Please wait a few moments before trying again.",
    TIMEOUT: "The server took too long to respond. Please try again.",
    GENERIC_FAILURE: "Something went wrong. Please try again.",
  },
} as const;

export const SUCCESS_MESSAGES = {
  AUTH: {
    LOGIN_SUCCESS: "Welcome back! Redirecting to your dashboard...",
    LOGOUT_SUCCESS: "You have been successfully signed out.",
    PASSWORD_CHANGED: "Your password has been updated successfully.",
    PASSWORD_RESET_SENT: "Password reset instructions have been sent to your email.",
    SESSION_REVOKED: "Device session has been successfully revoked.",
  },
  OPERATION: {
    SAVED: "Changes have been saved successfully.",
    CREATED: "Created successfully.",
    DELETED: "Removed successfully.",
    UPDATED: "Updated successfully.",
  },
} as const;

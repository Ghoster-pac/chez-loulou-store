/**
 * Authentication feature module boundary.
 *
 * Client-safe exports only. Server-only modules (queries, actions,
 * admin-actions) are imported directly by Server Components and Server Actions
 * to avoid pulling secrets or request APIs into client bundles.
 */
export type {
  AddressRecord,
  AdminOrderDetailRecord,
  AdminOrderRecord,
  AdminProfileRecord,
  AuthContext,
  AuthProfile,
  AuthUserSummary,
  OrderDetailRecord,
  OrderItemRecord,
  OrderRecord,
  PaymentRecord,
  UserRole,
} from "./types";

export { canCustomerCancelOrder, evaluateAdminAccess, isActiveAdmin } from "./authorization";
export type { AdminAccess, AdminDenialReason } from "./authorization";

export {
  formatAddressLines,
  formatDate,
  formatDateTime,
  formatFulfillment,
  formatMoney,
  formatOrderStatus,
  formatPaymentMethod,
  formatPaymentStatus,
  formatRole,
  orderStatusTone,
} from "./format";

export {
  getSafePostAuthPath,
  getSafeRedirectPath,
  normalizeEmail,
  validateAddressInput,
  validateEmail,
  validateFullName,
  validateLoginInput,
  validateNewPassword,
  validateNewPasswordInput,
  validatePasswordResetRequest,
  validatePhone,
  validateProfileInput,
  validateSignUpInput,
} from "./validation";
export type {
  AddressInput,
  FieldErrors,
  LoginInput,
  NewPasswordInput,
  PasswordResetRequestInput,
  ProfileInput,
  SignUpInput,
} from "./validation";

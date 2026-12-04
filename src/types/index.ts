export type CurrencyCode = "INR" | "USD";

export interface Money {
  /** Monetary amount in minor units (e.g., paise for INR, cents for USD). */
  amountMinor: number;
  currency: CurrencyCode;
}

export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "PAYMENT_ERROR"
  | "INTERNAL_ERROR";

export interface ApiErrorPayload {
  code: ErrorCode;
  message: string;
  fieldErrors?: Record<string, string[]>;
}

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: ApiErrorPayload };

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export type UserRole = "customer" | "admin";

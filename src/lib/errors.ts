import { ZodError } from "zod";
import type { ActionResult, ApiErrorPayload, ErrorCode } from "@/types";

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly fieldErrors?: Record<string, string[]>;

  constructor(
    code: ErrorCode,
    message: string,
    statusCode = 500,
    fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.fieldErrors = fieldErrors;
  }
}

export class ValidationError extends AppError {
  constructor(message = "Invalid input provided.", fieldErrors?: Record<string, string[]>) {
    super("VALIDATION_ERROR", message, 400, fieldErrors);
    this.name = "ValidationError";
  }
}

export class AuthenticationError extends AppError {
  constructor(message = "Authentication is required.") {
    super("UNAUTHORIZED", message, 401);
    this.name = "AuthenticationError";
  }
}

export class AuthorizationError extends AppError {
  constructor(message = "You do not have permission to perform this action.") {
    super("FORBIDDEN", message, 403);
    this.name = "AuthorizationError";
  }
}

export class NotFoundError extends AppError {
  constructor(message = "The requested resource was not found.") {
    super("NOT_FOUND", message, 404);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends AppError {
  constructor(message = "A conflict occurred with the current state.") {
    super("CONFLICT", message, 409);
    this.name = "ConflictError";
  }
}

export class RateLimitError extends AppError {
  constructor(message = "Too many requests. Please try again shortly.") {
    super("RATE_LIMITED", message, 429);
    this.name = "RateLimitError";
  }
}

function mapZodError(error: ZodError): { status: number; payload: ApiErrorPayload } {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_root";
    if (!fieldErrors[key]) {
      fieldErrors[key] = [];
    }
    fieldErrors[key].push(issue.message);
  }

  return {
    status: 400,
    payload: {
      code: "VALIDATION_ERROR",
      message: "Please check the highlighted fields and try again.",
      fieldErrors,
    },
  };
}

/**
 * Converts any thrown error into a safe, client-facing HTTP status and payload
 * without exposing stack traces, database details, or credentials.
 */
export function toSafeErrorPayload(error: unknown): {
  status: number;
  payload: ApiErrorPayload;
} {
  if (error instanceof ZodError) {
    return mapZodError(error);
  }

  if (error instanceof AppError) {
    return {
      status: error.statusCode,
      payload: {
        code: error.code,
        message: error.message,
        ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
      },
    };
  }

  return {
    status: 500,
    payload: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred. Please try again later.",
    },
  };
}

export function actionSuccess<T>(data: T): ActionResult<T> {
  return { success: true, data };
}

export function actionError(error: unknown): ActionResult<never> {
  const { payload } = toSafeErrorPayload(error);
  return { success: false, error: payload };
}

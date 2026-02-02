import { type Request, type Response, type NextFunction } from "express";
import { ZodError } from "zod";
import {
  ApiValidationError,
  ApiError,
  ExternalApiError,
} from "../types/errors.js";
import { createModuleLogger } from "../config/logger.js";

// Create a logger instance scoped to this module for clearer log output
const logger = createModuleLogger("errorHandler");

// ---------- helpers ----------

// Checks whether the error comes from Mongoose field-level validation
const isMongooseValidationError = (err: Error): boolean =>
  err.name === "ValidationError";

// Checks whether the error is a Mongoose CastError (e.g. invalid ObjectId)
const isMongooseCastError = (err: Error): boolean => err.name === "CastError";

// Checks whether MongoDB rejected a write because of a unique-index violation
const isDuplicateKeyError = (err: Error): boolean =>
  err.name === "MongoServerError" && (err as any).code === 11000;

// ---------- middleware ----------

// Express error-handling middleware.
// Must have exactly 4 parameters so Express recognises it as an error handler.
// It inspects the error type and sends back a structured JSON response.
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction, // required by Express but unused — we always send a response
): void => {
  // --- 1. Application-level validation errors (thrown by our own code) ---
  if (err instanceof ApiValidationError) {
    // Return per-field validation messages so the client can highlight each field
    res.status(400).json({
      success: false,
      message: "Validation Error",
      error_code: err.errorCode,
      errors: Object.entries(err.validationErrors).map(([field, messages]) => ({
        field,
        messages: Array.isArray(messages) ? messages : [messages],
      })),
    });
    return;
  }

  // --- 3. General API errors thrown intentionally in our codebase ---
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      error_code: err.errorCode,
    });
    return;
  }

  // --- 4. Zod schema validation errors (from request validation) ---
  if (err instanceof ZodError) {
    // Map each Zod issue to a simple { field, message } object
    res.status(400).json({
      success: false,
      message: "Validation Error",
      errors: err.issues.map((issue) => ({
        field: issue.path.join("."), // e.g. "address.street"
        message: issue.message,
      })),
    });
    return;
  }

  // --- 5. Mongoose / MongoDB errors ---
  // These are not thrown by our code, so we translate them into user-friendly messages.
  let statusCode = 500;
  let message = "Internal Server Error";

  if (isMongooseValidationError(err)) {
    statusCode = 400;
    message = "Validation Error";
  } else if (isMongooseCastError(err)) {
    statusCode = 400;
    message = "Invalid ID format";
  } else if (isDuplicateKeyError(err)) {
    statusCode = 400;
    message = "Duplicate field value entered";
  }

  // --- 6. Log the error for observability ---
  logger.error(
    {
      error: err.message,
      statusCode,
      stack: err.stack,
      url: req.url,
      method: req.method,
      ip: req.ip,
    },
    `${statusCode} Error: ${message}`,
  );

  // --- 7. Send the response ---
  // In development, include the stack trace for easier debugging
  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

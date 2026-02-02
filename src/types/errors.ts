// Base class for all custom API errors.
// Extends the native Error class with an HTTP status code and an application-specific error code.
export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;

  constructor(statusCode: number, message: string, errorCode: string) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    // Preserve the correct prototype chain so `instanceof` checks work
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

// Thrown when request body / query / params fail validation.
// Carries a record of field names mapped to their validation messages.
export class ApiValidationError extends ApiError {
  public readonly validationErrors: Record<string, string | string[]>;

  constructor(
    validationErrors: Record<string, string | string[]>,
    errorCode: string = "VALIDATION_ERROR",
  ) {
    super(400, "Validation Error", errorCode);
    this.validationErrors = validationErrors;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

// Thrown when a call to an external service (e.g. a booking API) fails.
// Includes an optional `detail` field for extra context from the external service.
export class ExternalApiError extends ApiError {
  public readonly detail?: string;

  constructor(
    statusCode: number,
    message: string,
    errorCode: string,
    detail?: string,
  ) {
    super(statusCode, message, errorCode);
    this.detail = detail;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

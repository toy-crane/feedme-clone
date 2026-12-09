export type ConvertErrorCode =
  | "INVALID_URL"
  | "BLOCKED_HOST"
  | "FETCH_FAILED"
  | "TIMEOUT"
  | "NOT_HTML"
  | "TOO_LARGE"
  | "NO_CONTENT";

export class ConvertError extends Error {
  constructor(
    readonly code: ConvertErrorCode,
    message: string,
    readonly status: number = 502
  ) {
    super(message);
  }
}

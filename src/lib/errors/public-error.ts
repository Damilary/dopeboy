export class PublicError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PublicError";
  }
}

export function toPublicErrorMessage(error: unknown, fallback: string): string {
  return error instanceof PublicError && error.message.trim()
    ? error.message
    : fallback;
}

export function toSafeErrorLogCode(error: unknown): string {
  if (error instanceof PublicError) return "public-error";
  return error instanceof Error ? "internal-error" : "unknown-error";
}

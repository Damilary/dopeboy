export function isMockPaymentModeEnabled(
  environment: { NODE_ENV?: string; DOPEBOY_PAYMENT_MODE?: string } = process.env,
): boolean {
  return (environment.NODE_ENV === "development" || environment.NODE_ENV === "test")
    && environment.DOPEBOY_PAYMENT_MODE === "mock";
}

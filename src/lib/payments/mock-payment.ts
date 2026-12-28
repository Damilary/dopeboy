export type MockPaymentScenario = "success" | "failed";

export interface MockPaymentRequest {
  orderId: string;
  email: string;
  amount: number;
  scenario: MockPaymentScenario;
}

export interface MockPaymentSuccessResponse {
  status: "success";
  reference: string;
  orderId: string;
  message: string;
}

export interface MockPaymentFailureResponse {
  status: "failed";
  reference: string;
  orderId: string;
  message: string;
}

export interface MockPaymentErrorResponse {
  status: "error";
  error: string;
}

export type MockPaymentResponse =
  | MockPaymentSuccessResponse
  | MockPaymentFailureResponse
  | MockPaymentErrorResponse;

type ParseResult =
  | { success: true; data: MockPaymentRequest }
  | { success: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function parseMockPaymentRequest(value: unknown): ParseResult {
  if (!isRecord(value)) {
    return { success: false, error: "A JSON request body is required." };
  }

  const orderId = value.orderId;
  const email = value.email;
  const amount = value.amount;
  const scenario = value.scenario ?? "success";

  if (typeof orderId !== "string" || !orderId.trim()) {
    return { success: false, error: "A valid orderId is required." };
  }

  if (typeof email !== "string" || !isEmail(email)) {
    return { success: false, error: "A valid email is required." };
  }

  if (!Number.isSafeInteger(amount) || Number(amount) <= 0) {
    return {
      success: false,
      error: "amount must be a positive integer in simulated kobo.",
    };
  }

  if (scenario !== "success" && scenario !== "failed") {
    return {
      success: false,
      error: "scenario must be either success or failed.",
    };
  }

  return {
    success: true,
    data: {
      orderId: orderId.trim(),
      email: email.trim(),
      amount: Number(amount),
      scenario,
    },
  };
}

export function isMockPaymentResponse(value: unknown): value is MockPaymentResponse {
  if (!isRecord(value) || typeof value.status !== "string") {
    return false;
  }

  if (value.status === "error") {
    return typeof value.error === "string";
  }

  if (value.status !== "success" && value.status !== "failed") {
    return false;
  }

  return (
    typeof value.reference === "string" &&
    typeof value.orderId === "string" &&
    typeof value.message === "string"
  );
}

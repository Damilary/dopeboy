import { NextResponse } from "next/server";
import { limitRequestBody, withSecurityHeaders } from "@/lib/api/security";
import { checkoutChannelConfig } from "@/lib/checkout/channel-config";
import { acceptTestQuote, CheckoutInputError, recoverChannelRequest, submitChannelRequest, testOperatorRequest, validRequestKey } from "@/lib/checkout/channel-request";

export const runtime = "nodejs";

function reply(data: unknown, status = 200) {
  return withSecurityHeaders(NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } }));
}

function failure(error: unknown) {
  return error instanceof CheckoutInputError ? reply({ error: error.message }, error.status)
    : reply({ error: "Checkout request could not be processed. Retry with the same request." }, 500);
}

export async function GET(request: Request) {
  const config = checkoutChannelConfig();
  if (!config) return reply({ error: "Checkout test is disabled." }, 404);
  const intent = new URL(request.url).searchParams.get("intent");
  const reference = new URL(request.url).searchParams.get("operatorRequest");
  if (reference !== null) {
    if (!validRequestKey(reference)) return reply({ error: "Invalid request reference." }, 400);
    try { return reply(testOperatorRequest(config, request.headers.get("x-checkout-test-operator"), reference)); }
    catch (error) { return failure(error); }
  }
  if (!intent) return reply({ store: config.store, paystack: Boolean(config.paystack), operator: Boolean(config.operatorKey) });
  const owner = request.headers.get("x-checkout-recovery");
  if (!validRequestKey(owner) || !validRequestKey(intent)) return reply({ error: "Request not found." }, 404);
  try {
    return reply(await recoverChannelRequest(config, owner, intent, new URL(request.url).searchParams.get("verify") === "1"));
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  const config = checkoutChannelConfig();
  if (!config) return reply({ error: "Checkout test is disabled." }, 404);
  const owner = request.headers.get("x-checkout-recovery");
  try {
    const bounded = await limitRequestBody(request);
    if (!bounded) return reply({ error: "Request too large." }, 413);
    const body = await bounded.json().catch(() => null);
    if (body?.action === "issue_quote" && validRequestKey(body.reference)) {
      return reply(testOperatorRequest(config, request.headers.get("x-checkout-test-operator"), body.reference, body.offer ?? null));
    }
    if (!validRequestKey(owner)) return reply({ error: "Invalid recovery key." }, 400);
    if (body?.action === "accept_quote" && validRequestKey(body.intent) && validRequestKey(body.quoteId)) {
      return reply(acceptTestQuote(config, owner, body.intent, body.quoteId));
    }
    if (!body || !validRequestKey(body.intent) || (body.channel !== "whatsapp" && body.channel !== "paystack")) {
      return reply({ error: "Invalid checkout request." }, 400);
    }
    return reply(await submitChannelRequest(config, owner, body.intent, body.channel, body.lines));
  } catch (error) { return failure(error); }
}

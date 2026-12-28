import { describe, it, expect, vi } from "vitest";
import { createPaystackTransport, type ExpectedPayment, type Requester } from "./paystack-transport";
const config = { secret: "synthetic-transport-fixture", account: "fixture-account", environment: "test" as const, callbackOrigins: ["https://store.example"] };
const p: ExpectedPayment = { reference: "fixture-ref=1", amount: 10000, currency: "NGN", attemptId: "attempt-1", orderId: "order-1" };
const data = (extra: object = {}) => ({ reference: p.reference, amount: p.amount, currency: p.currency, domain: "test", status: "success", ...extra });
const response = (d: unknown, status = true) => new Response(JSON.stringify({ status, data: d }));
const setup = (r: Response | Error) => { const request = vi.fn<Requester>().mockImplementation(async () => { if (r instanceof Error) throw r; return r; }); return { request, transport: createPaystackTransport(config, request) }; };
describe("unselected Paystack transport", () => {
  it("has no import/constructor network call and sends exact initialization with redirect disabled", async () => {
    const {request,transport} = setup(response({ reference:p.reference, access_code:"fixture-access", authorization_url:"https://checkout.paystack.com/fixture" }));
    expect(request).not.toHaveBeenCalled();
    expect((await transport.initialize({...p,email:"fixture@example.test",callbackUrl:"https://store.example/return"})).outcome).toBe("initialized");
    const [url,init] = request.mock.calls[0];
    expect(url).toBe("https://api.paystack.co/transaction/initialize");
    expect(init.redirect).toBe("error"); expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(JSON.parse(String(init.body))).toEqual({reference:p.reference,amount:10000,currency:"NGN",email:"fixture@example.test",callback_url:"https://store.example/return"});
  });
  it.each([0,-1,1.2,Number.MAX_SAFE_INTEGER+1])("rejects amount %s before network", async amount => { const s=setup(response(data())); await expect(s.transport.initialize({...p,amount,email:"fixture@example.test"})).rejects.toThrow(); expect(s.request).not.toHaveBeenCalled(); });
  it.each([{reference:"../escape"},{currency:""},{attemptId:""},{orderId:""},{email:"bad"},{callbackUrl:"https://evil.example/"},{callbackUrl:"https://x:y@store.example/"}])("rejects invalid input %j", async bad => {const s=setup(response(data()));await expect(s.transport.initialize({...p,email:"fixture@example.test",...bad})).rejects.toThrow();expect(s.request).not.toHaveBeenCalled();});
  it("verifies encoded reference and explicit configured account attribution", async () => {
    const s=setup(response(data())); const result=await s.transport.verify(p);
    expect(result).toEqual({outcome:"verified_success",reference:p.reference,account:config.account,environment:"test",accountEvidence:"configured-authenticated-context-only",providerStatus:"success"});
    expect(s.request.mock.calls[0][0]).toBe("https://api.paystack.co/transaction/verify/fixture-ref%3D1");
  });
  it.each(["pending","ongoing","processing","queued","failed","abandoned","reversed","unknown"])("financial %s never yields success", async status => {
    const s=setup(response(data({status}))); const result=await s.transport.verify(p);
    expect(result.outcome).toBe(["pending","ongoing","processing","queued"].includes(status)?"pending":status==="reversed"?"reversed":["failed","abandoned"].includes(status)?"verified_failure":"unknown");
  });
  it.each([{amount:9999},{amount:"10000"},{currency:"USD"},{reference:"other"},{domain:"live"},{domain:undefined}])("rejects financial mismatch %j", async extra => {expect((await setup(response(data(extra))).transport.verify(p)).outcome).toBe("mismatch");});
  it.each([
    [{ amount: 10153, requested_amount: 10000, fees: 153 }, "verified_success"],
    [{ amount: 10153, requested_amount: 10000, fees: 152 }, "mismatch"],
    [{ amount: 10153, requested_amount: 9999, fees: 154 }, "mismatch"],
    [{ amount: 10153, requested_amount: 10000, fees: null }, "mismatch"],
    [{ amount: 10153, requested_amount: 10000, fees: null, status: "abandoned" }, "verified_failure"],
  ] as const)("reconciles explicit test fees %j", async (extra, outcome) => {
    const request = vi.fn<Requester>().mockResolvedValue(response(data(extra)));
    const transport = createPaystackTransport({ ...config, reconcileTestFees: true }, request);
    expect((await transport.verify(p)).outcome).toBe(outcome);
  });
  it.each([new Response("bad"),new Response("x",{status:500}),new Response("x",{status:302}),new Response("x".repeat(65537)),response(data(),false),new Error("sensitive-error")])("handles malformed/ambiguous transport without exposing errors", async r => {const s=setup(r);const result=await s.transport.verify(p);expect(result.outcome).toBe("unknown");expect(JSON.stringify(result)).not.toContain("sensitive");expect(s.request).toHaveBeenCalledTimes(1);});
  it("bounds a requester that ignores cancellation and never retries init", async () => {
    vi.useFakeTimers();
    try { const request=vi.fn<Requester>(()=>new Promise(()=>{}));const t=createPaystackTransport(config,request);const result=t.initialize({...p,email:"fixture@example.test"});await vi.advanceTimersByTimeAsync(10001);expect((await result).outcome).toBe("unknown");expect(request).toHaveBeenCalledTimes(1);expect(request.mock.calls[0][1].signal?.aborted).toBe(true); } finally {vi.useRealTimers();}
  });
  it.each(["http://checkout.paystack.com/x","https://evil.example/x","https://checkout.paystack.com.evil.example/x","https://user@checkout.paystack.com/x"]) ("rejects unsafe authorization URL %s", async authorization_url=>{expect((await setup(response({reference:p.reference,access_code:"x",authorization_url})).transport.initialize({...p,email:"fixture@example.test"})).outcome).toBe("unknown");});
  it("rejects mismatched initialization reference",async()=>{expect((await setup(response({reference:"other"})).transport.initialize({...p,email:"fixture@example.test"})).outcome).toBe("mismatch");});
});

describe("transport resource and configuration boundaries",()=>{
 it("rejects empty secret/account and unsafe callback origin before requests",()=>{const request=vi.fn<Requester>();for(const extra of [{secret:""},{account:" "},{callbackOrigins:["http://store.example"]},{callbackOrigins:["https://store.example/path"]}])expect(()=>createPaystackTransport({...config,...extra},request)).toThrow();expect(request).not.toHaveBeenCalled();});
 it("does not echo secret or arbitrary provider fields in observations",async()=>{const s=setup(response(data({secret:config.secret,authorization:{secret:config.secret}})));expect(JSON.stringify(await s.transport.verify(p))).not.toContain(config.secret);});
 it("times out stalled response body after headers without granting success",async()=>{vi.useFakeTimers();let cancelled=false;try{const body=new ReadableStream<Uint8Array>({cancel(){cancelled=true;}});const s=setup(new Response(body));const pending=s.transport.verify(p);await vi.advanceTimersByTimeAsync(10001);expect((await pending).outcome).toBe("unknown");expect(s.request).toHaveBeenCalledTimes(1);expect(s.request.mock.calls[0][1].signal?.aborted).toBe(true);}finally{vi.useRealTimers();}expect(cancelled).toBe(true);});
 it("rejects a redirected or foreign-origin response",async()=>{for(const extra of [{redirected:true},{url:"https://evil.example/transaction/verify"}]){const r=response(data());for(const [key,value] of Object.entries(extra))Object.defineProperty(r,key,{value});expect((await setup(r).transport.verify(p)).outcome).toBe("unknown");}});
});

it("cancels non-success and redirected bodies without waiting for data",async()=>{for(const status of [500,302]){let cancelled=false;const body=new ReadableStream<Uint8Array>({cancel(){cancelled=true;}});const s=setup(new Response(body,{status}));expect((await s.transport.verify(p)).outcome).toBe("unknown");expect(cancelled).toBe(true);expect(s.request.mock.calls[0][1].signal?.aborted).toBe(true);expect(s.request).toHaveBeenCalledTimes(1);}});

import { createHmac } from "node:crypto";
import { describe,it,expect } from "vitest";
import { verifyPaystackSignature,paystackEventIdentity } from "./paystack-authenticity";
const secret="synthetic-hmac-fixture";
const raw=Buffer.from('{ "event":"charge.success", "data":{"reference":"fixture-reference","amount":100} }');
const signature=createHmac("sha512",secret).update(raw).digest("hex");
describe("raw authenticity and identity",()=>{
 it("accepts correct signature and uppercase hex",()=>{expect(verifyPaystackSignature(raw,signature,secret)).toBe(true);expect(verifyPaystackSignature(raw,signature.toUpperCase(),secret)).toBe(true);});
 it.each([undefined,null,[signature],"",signature.slice(1),"z".repeat(128)])("denies malformed header %j",s=>expect(verifyPaystackSignature(raw,s,secret)).toBe(false));
 it("denies changed raw bytes, wrong key and reserialization",()=>{expect(verifyPaystackSignature(Buffer.concat([raw,Buffer.from(" ")]),signature,secret)).toBe(false);expect(verifyPaystackSignature(raw,signature,"wrong")).toBe(false);expect(verifyPaystackSignature(Buffer.from(JSON.stringify(JSON.parse(raw.toString()))),signature,secret)).toBe(false);});
 it("same event identity preserves changed-payload conflict detection",()=>{const first=paystackEventIdentity(raw);expect(paystackEventIdentity(raw)).toEqual(first);const changed=paystackEventIdentity(Buffer.from(raw.toString().replace('100','200')));expect(changed.identity).toBe(first.identity);expect(changed.payloadDigest).not.toBe(first.payloadDigest);});
 it("distinguishes event types and uses digest fallback",()=>{expect(paystackEventIdentity(Buffer.from(raw.toString().replace('charge.success','charge.failed'))).identity).not.toBe(paystackEventIdentity(raw).identity);const x=paystackEventIdentity(Buffer.from('{"event":"charge.success"}'));expect(x.identity).toContain(x.payloadDigest);});
 it("rejects malformed event shapes",()=>{for(const value of ['null','[]','{}','invalid']) expect(()=>paystackEventIdentity(Buffer.from(value))).toThrow();});
});

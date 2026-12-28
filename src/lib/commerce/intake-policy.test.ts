import { describe,it,expect } from "vitest";
import { evaluateIntake,type IntakeRecord } from "./intake-policy";
const initial: IntakeRecord = {
 fixture_only:true,product:{id:"product",brand_claim:null,claims_verified:true},
 variants:[{id:"M",product_id:"product",quantity:3,availability_confirmed:true},{id:"L",product_id:"product",quantity:2,availability_confirmed:true}],
 vendor:{terms_approved:true},offer:{product_id:"product",variant_ids:["M","L"],retail_minor:3200000,currency:"NGN",unit:"minor",price_approved:true,price_conflict:false,availability_observed_at:"2026-10-26T00:00:00Z",availability_valid_until:"2026-10-27T00:00:00Z"},
 media:{rights_verified:true},delivery:{route_verified:true,promise_authorized:true},returns:{framework_approved:true},
};
const fresh=()=>structuredClone(initial);
const run=(r:IntakeRecord,id="M",quantity=1,clock="2026-10-26T12:00:00Z")=>evaluateIntake(r,{variantId:id,quantity},clock);
describe("action-specific normalized intake",()=>{
 it("complete fictional offer is reviewable but never authorizes a real sale or catalogue publication",()=>{const r=run(fresh());expect(r.readyForHumanReview).toBe(true);expect(r.commitmentBlockers).toEqual([]);expect(r.realCommitmentAuthorized).toBe(false);expect(r.syntheticOnly).toBe(true);expect(r.requiresHumanConfirmation).toBe(true);expect(r.catalogueVisibility).toBe("SEPARATE_ELIGIBILITY_AND_PUBLICATION_GATE");});
 it("unavailable L never blocks confirmed M",()=>{const x=fresh();x.variants[1].quantity=null;x.variants[1].availability_confirmed=false;expect(run(x,"M").commitmentBlockers).toEqual([]);expect(run(x,"L").commitmentBlockers).toEqual(["availability"]);expect(run(x).variantReadiness).toEqual([{variantId:"M",blockers:[]},{variantId:"L",blockers:["availability"]}]);});
 it("unknown selected stock stays private-review eligible without a stock promise",()=>{const x=fresh();x.variants[0].quantity=null;const r=run(x);expect(r.commitmentBlockers).toEqual(["availability"]);expect(r.candidateIntake).toBe("ACCEPT_FOR_REVIEW");});
 it.each([0,-1,1.5])("rejects quantity %s",quantity=>expect(()=>run(fresh(),"M",quantity)).toThrow());
 it("requested quantity cannot exceed confirmed quantity",()=>expect(run(fresh(),"M",4).commitmentBlockers).toEqual(["availability"]));
 it("unknown image rights restrict image only",()=>{const x=fresh();x.media.rights_verified=false;expect(run(x).useRestrictions).toEqual(["withhold_media"]);expect(run(x).commitmentBlockers).toEqual([]);});
 it("unsupported brand claim restricts claim only",()=>{const x=fresh();x.product.brand_claim="unverified";x.product.claims_verified=false;expect(run(x).useRestrictions).toEqual(["omit_claim"]);expect(run(x).commitmentBlockers).toEqual([]);});
 it("both use restrictions coexist without becoming commitment blockers",()=>{const x=fresh();x.media.rights_verified=false;x.product.brand_claim="unverified";x.product.claims_verified=false;expect(run(x).useRestrictions).toEqual(["withhold_media","omit_claim"]);expect(run(x).readyForHumanReview).toBe(true);});
 it.each(["missing",""])("rejects unknown selected variant %s",id=>expect(run(fresh(),id).commitmentBlockers).toEqual(["variant_identity"]));
 it("rejects cross-product, missing offer membership and ambiguous duplicate IDs",()=>{for(const kind of ["parent","membership","duplicate"]){const x=fresh();if(kind==="parent")x.variants[0].product_id="other";if(kind==="membership")x.offer.variant_ids=["L"];if(kind==="duplicate")x.variants.push({...x.variants[0]});expect(run(x).commitmentBlockers).toEqual(["variant_identity"]);}});
 it.each(["2026-10-27T00:00:00Z","2026-10-25T23:59:59Z"])("expired/future observation at %s requires confirmation",clock=>expect(run(fresh(),"M",1,clock).commitmentBlockers).toEqual(["availability_freshness"]));
 it("unknown or invalid expiry never invents a TTL",()=>{for(const expiry of [null,"invalid"]){const x=fresh();x.offer.availability_valid_until=expiry;expect(run(x).commitmentBlockers).toEqual(["availability_freshness"]);}});
 it("keeps commercial blockers independent",()=>{const x=fresh();x.vendor.terms_approved=false;x.offer.retail_minor=null;x.offer.price_conflict=true;x.offer.unit="unknown";x.delivery.route_verified=false;x.returns.framework_approved=false;expect(run(x).commitmentBlockers).toEqual(["vendor_terms","price_authority","currency_units","price_conflict","delivery","returns"]);});
 it("does not mutate input or return private source fields",()=>{const x=fresh();const before=structuredClone(x);const result=run(x);expect(x).toEqual(before);expect(Object.keys(result)).not.toContain("vendor");expect(Object.keys(result)).not.toContain("offer");});
 it("non-synthetic input still requires human authority",()=>{const x=fresh();x.fixture_only=false;expect(run(x).syntheticOnly).toBe(false);expect(run(x).realCommitmentAuthorized).toBe(false);});
});

import Database from "better-sqlite3";
import { createHash } from "node:crypto";
import { vi,it,expect,beforeEach,afterEach,describe } from "vitest";
import { initSchema } from "../db/schema";
const state=vi.hoisted(()=>({db:undefined as unknown as Database.Database,cookies:new Map<string,string>()}));
const seedImport=vi.hoisted(()=>vi.fn(()=>{throw new Error("Real seed import forbidden");}));
vi.mock("@/lib/db/seed",()=>({ensureDatabaseSeeded:seedImport}));
vi.mock("next/headers",()=>({cookies:async()=>({get:(name:string)=>state.cookies.has(name)?{value:state.cookies.get(name)}:undefined})}));
let add: typeof import("../../app/api/cart/[cartId]/items/route").POST;
let read: typeof import("../../app/api/orders/[orderId]/route").GET;
const cart="11111111-1111-4111-8111-111111111111";
const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
beforeEach(async()=>{vi.resetModules();state.cookies.clear();state.db=new Database(":memory:");state.db.pragma("foreign_keys=ON");initSchema(state.db);vi.doMock("@/lib/db/client",()=>({db:state.db}));({POST:add}=await import("../../app/api/cart/[cartId]/items/route"));({GET:read}=await import("../../app/api/orders/[orderId]/route"));state.db.prepare("INSERT INTO categories(id,slug,name) VALUES ('cat','cat','Category')").run();for(const n of [1,2]){state.db.prepare("INSERT INTO products(id,slug,public_name,public_description,category_id,retail_price) VALUES (?,?, 'Same name','Synthetic','cat',10000)").run(`p${n}`,`slug${n}`);state.db.prepare("INSERT INTO product_variants(id,product_id,name,sku) VALUES (?,?,?,?)").run(`v${n}`,`p${n}`,`Size${n}`,`FIXTURE-SKU${n}`);state.db.prepare("INSERT INTO orders(id,order_number,customer_id,customer_email,shipping_address_json,subtotal,total,payment_reference,order_access_token_hash) VALUES (?,?,?,?,?,10000,10000,?,?)").run(`o${n}`,`N${n}`,`c${n}`,`private${n}@example.test`,JSON.stringify({address:"Fictional private address"}),`ref${n}`,hash(`fixture-token${n}`));}});
afterEach(()=>{expect(seedImport).not.toHaveBeenCalled();state.db.close();vi.doUnmock("@/lib/db/client");vi.resetModules();});
const snapshot=()=>{const tables=state.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as {name:string}[];return tables.map(({name})=>({name,rows:state.db.prepare(`SELECT * FROM "${name}" ORDER BY rowid`).all()}));};
const addRequest=(productId:string,variantId:string)=>add(new Request("http://fixture.invalid/api/cart/items",{method:"POST",headers:{"Content-Type":"application/json",cookie:`cart_id=${cart}`},body:JSON.stringify({productId,variantId,quantity:1})}),{params:Promise.resolve({cartId:cart})});
describe("A03 actual cart route and real owned SQLite",()=>{
 it.each([["p1","v2"],["p2","v1"]])("cross-product %s/%s denies with all persisted tables unchanged",async(p,v)=>{const before=snapshot();const response=await addRequest(p,v);expect(response.status).toBe(400);expect((await response.json()).success).toBe(false);expect(snapshot()).toEqual(before);});
 it("namesake products retain distinct IDs with no implicit substitution",async()=>{expect((await addRequest("p1","v1")).status).toBe(200);expect((await addRequest("p2","v2")).status).toBe(200);expect(state.db.prepare("SELECT product_id,variant_id,quantity FROM cart_items ORDER BY product_id").all()).toEqual([{product_id:"p1",variant_id:"v1",quantity:1},{product_id:"p2",variant_id:"v2",quantity:1}]);});
});
describe("C07 legacy order aliases only; request recovery remains absent",()=>{
 for(const alias of ["o1","N1","ref1"]){
  it.each([undefined,"wrong","fixture-token2"])(`${alias}: missing/wrong/cross-order token %s reveals no private fields`,async token=>{const before=snapshot();const response=await read(new Request("http://fixture.invalid/api/orders/x",{headers:token?{"x-order-access-token":token}:{}}),{params:Promise.resolve({orderId:alias})});expect(response.status).toBe(401);const body=await response.text();expect(body).not.toContain("private1");expect(body).not.toContain("Fictional private");expect(body).not.toContain(hash("fixture-token1"));expect(snapshot()).toEqual(before);});
  it(`${alias}: correct bound token returns only that order`,async()=>{const response=await read(new Request("http://fixture.invalid/api/orders/x",{headers:{"x-order-access-token":"fixture-token1"}}),{params:Promise.resolve({orderId:alias})});expect(response.status).toBe(200);const body=await response.json();expect(body.data.id).toBe("o1");expect(body.data.customerEmail).toBe("private1@example.test");expect(JSON.stringify(body)).not.toContain("fixture-token1");expect(JSON.stringify(body)).not.toContain(hash("fixture-token1"));});
 }
 it("arbitrary unknown request identity returns no private data",async()=>{const r=await read(new Request("http://fixture.invalid/api/orders/x"),{params:Promise.resolve({orderId:"arbitrary-request"})});expect(r.status).toBe(404);expect(await r.text()).not.toContain("private1");});
 it("bound cookie supports recovery without cross-order cookie reuse",async()=>{state.cookies.set("order_access_o2","fixture-token2");const denied=await read(new Request("http://fixture.invalid/api/orders/x"),{params:Promise.resolve({orderId:"o1"})});expect(denied.status).toBe(401);state.cookies.set("order_access_o1","fixture-token1");const allowed=await read(new Request("http://fixture.invalid/api/orders/x"),{params:Promise.resolve({orderId:"o1"})});expect(allowed.status).toBe(200);});
});

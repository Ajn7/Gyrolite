import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import pg from "pg";
const url=new URL(process.env.DATABASE_URL);
if(!["localhost","127.0.0.1"].includes(url.hostname)||url.port!=="54322")throw Error("This test requires a disposable local Supabase database");
const root=new pg.Client({connectionString:url.href});await root.connect();
const users=[randomUUID(),randomUUID()];const code="RACE"+randomUUID().replaceAll("-","");const clients=[];
try{
 await root.query("insert into public.coupons(code,percent_bps,cap,capacity,starts_at,ends_at) values($1,1000,5000,1,now()-interval '1 day',now()+interval '1 day')",[code]);
 for(const id of users){
  await root.query("insert into auth.users(id,email,email_confirmed_at) values($1,$2,now())",[id,id+"@example.test"]);
  const client=new pg.Client({connectionString:url.href});await client.connect();clients.push(client);
  await client.query("set role authenticated");
  await client.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:id,role:"authenticated",aal:"aal1"})]);
  const side=(text)=>({fabricJson:{objects:[{type:"IText",fontFamily:"Geist",width:60,height:20,left:220,top:200,text}]}});
  const design={id:"race",name:"Race fixture",productId:"classic-tee",shirtColor:"#1c1c1e",size:"M",sides:{front:side("F"),back:side("B")}};
  const {rows:[r]}=await client.query("select (public.save_design_revision($1,0)).id",[design]);
  await client.query("select public.change_cart(null,$1,1)",[r.id]);
 }
 const quotes=await Promise.all(clients.map(c=>c.query("select public.checkout_quote('LOCAL',$1) as quote",[code])));
 const outcomes=await Promise.allSettled(clients.map((c,i)=>c.query("select public.create_order_and_reserve_coupon($1,$2,$3)",[randomUUID(),quotes[i].rows[0].quote,"Fixture address"])));
 assert.equal(outcomes.filter(x=>x.status==="fulfilled").length,1);
 const failed=outcomes.find(x=>x.status==="rejected");assert.match(failed.reason.message,/Coupon exhausted/);
 console.log("Two independent PostgreSQL sessions competed for one available coupon. Exactly one order reserved it.");
}finally{
 await Promise.all(clients.map(c=>c.end()));
 // Only the two randomly generated customers and this test's coupon are in scope.
 await root.query("begin");
 try{
  await root.query("delete from public.order_history where order_id in(select id from public.orders where owner=any($1::uuid[]))",[users]);
  for(const table of ["public.orders","private.quotes","public.cart_lines","public.revisions"])
   await root.query("delete from "+table+" where owner=any($1::uuid[])",[users]);
  await root.query("delete from public.coupons where code=$1",[code]);await root.query("delete from auth.users where id=any($1::uuid[])",[users]);
  await root.query("commit");
 }catch(e){await root.query("rollback");throw e;}finally{await root.end();}
}

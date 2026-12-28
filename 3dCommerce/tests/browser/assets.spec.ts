import {test,expect} from "@playwright/test";
import sharp from "sharp";

test("private storage retains approved bytes after staging is reused",async({page})=>{
 test.skip(process.env.GYROLITE_STACK_TEST!=="1","Requires the local stack and disposable customer");
 await page.goto("/account");
 await page.getByLabel("Email",{exact:true}).fill(process.env.TEST_CUSTOMER_EMAIL!);
 await page.getByLabel("Password",{exact:true}).fill(process.env.TEST_CUSTOMER_PASSWORD!);
 await page.getByRole("button",{name:"Sign in",exact:true}).click();
 await expect(page.getByRole("button",{name:"Sign out"})).toBeVisible();
 const image=await sharp({create:{width:256,height:256,channels:4,background:"#ad4536"}}).png().toBuffer();
 const result=await page.evaluate(async base64=>{
  const api=async(action:string,details:Record<string,unknown>)=>{
   const r=await fetch("/api/commerce",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,...details})});
   if(!r.ok)throw Error("Asset operation failed: "+action+" "+r.status);return r.json();
  };
  const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
  const receipt=await api("start-upload",{mime:"image/png",bytes:bytes.length});
  const put=(body:Uint8Array<ArrayBuffer>)=>fetch(receipt.url,{method:"PUT",credentials:"omit",headers:{"Content-Type":"image/png"},body});
  if(!(await put(bytes)).ok)throw Error("Private staging transfer failed");
  let state="";
  for(let i=0;i<45&&state!=="validated";i++){
   state=(await api("finalize-upload",{id:receipt.id})).state;
   if(state==="rejected")throw Error("Fixture image rejected");
   if(state!=="validated")await new Promise(resolve=>setTimeout(resolve,1000));
  }
  if(state!=="validated")throw Error("Worker did not finish");
  await put(new Uint8Array(bytes.byteLength));
  const approved=await api("read-original",{asset:receipt.id});
  const r=await fetch(approved.url,{credentials:"omit"});if(!r.ok)throw Error("Approved original unavailable");
  const stored=new Uint8Array(await r.arrayBuffer());
  return stored.length===bytes.length&&stored.every((value,i)=>value===bytes[i]);
 },image.toString("base64"));
 expect(result).toBe(true);
});

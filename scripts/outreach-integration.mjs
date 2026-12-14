import {
  mkdtempSync,
  mkdirSync,
  copyFileSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
// Run only a disposable libSQL fixture, without inheriting any service configuration.
const tmp = mkdtempSync(resolve(".outreach-test-"));
try {
  for (const dir of ["lib", "lib/outreach", "db", "data"])
    mkdirSync(tmp + "/" + dir);
  for (const file of [
    "db/runtime.ts",
    "db/setup.ts",
    "lib/stripe.ts",
    "data/catalog.ts",
    ...["audit", "delivery", "provider", "model", "server", "schema"].map(
      (n) => "lib/outreach/" + n + ".mjs",
    ),
  ])
    copyFileSync(file, tmp + "/" + file);
  writeFileSync(
    tmp + "/tsconfig.json",
    JSON.stringify({
      compilerOptions: { baseUrl: ".", paths: { "@/*": ["./*"] } },
    }),
  );
  writeFileSync(tmp + "/data/marine.ts", "export const marineListings=[]");
  writeFileSync(
    tmp + "/data/excluded-businesses.ts",
    "export function isExcludedWebsite(){return false}",
  );
  writeFileSync(
    tmp + "/data/directory.ts",
    "export const directorySeed=Array.from({length:3},(_,i)=>({id:'fixture'+i,slug:'fixture'+i,mainSlug:i<2?'fixture':'other',name:i<2?'A & B Roofing':'Other',website:'',region:i===1?'pace-fl':'pensacola-fl',trade:'roofing',location:'',summary:'',sourceUrl:null,sourceVerifiedAt:null,publicEmail:'test@example.invalid',emailSourceUrl:'fixture',emailVerifiedAt:'2026-01-01',is_test:0}))\n",
  );
  writeFileSync(
    tmp + "/test.mjs",
    'import {sqlBatch,sqlOne,sqlRun,withFounding} from \'./db/runtime.ts\'\nimport {ddl} from \'./lib/outreach/schema.mjs\'\nimport {dashboard,action} from \'./lib/outreach/server.mjs\'\nimport {work,unsubscribe,signed,webhook} from \'./lib/outreach/delivery.mjs\'\nimport assert from \'node:assert/strict\'\nimport {createHmac} from \'node:crypto\'\nconst f={type:"membership",city:"Pensacola",category:"Roofing"}\nawait sqlBatch(ddl.map(sql=>({sql})))\nconst get=()=>dashboard({f})\nlet d=await get()\nassert.equal((await dashboard({f,selected:"fixture"})).selected.auto[0],"No website listed")\nassert.equal(d.stats["Unique businesses"],2)\nconst act=b=>action(b,"admin")\nfor(const id of ["fixture","other"])await act({op:"contact",id,value:{email:"test@example.invalid",verified:"2026-01-01",source:"fixture",proof:"fixture",consent:["membership"]}})\nd=await get()\nassert.equal(d.audience.duplicates,1)\nawait act({op:"settings",cfg:{...d.cfg,offer:true,paused:false},version:d.version})\nd=await get()\nassert.equal(await work(),0)\nObject.assign(process.env,{VERCEL_ENV:"production",OUTREACH_LIVE:"approved",OUTREACH_PROVIDER:"resend",OUTREACH_WEBHOOK:"whsec_YWJj",CRON_SECRET:"dummy",OUTREACH_KEY:"dummy",OUTREACH_INBOUND:"example.invalid"})\nd=await get();await act({op:"draft",f,start:Date.now()+200,name:"test",digest:d.audience.digest})\nd=await get()\nconst id=d.reports[0].id\nawait assert.rejects(act({op:"draft",f,start:Date.now()+1000,name:"duplicate",digest:d.audience.digest}))\nawait assert.rejects(act({op:"approve",id}));const preview=await act({op:"review",id});assert.equal(preview.messages[0].subject,"A & B Roofing + WhoKnowsAPro.com");for(const op of ["approve","pause","resume"])await act({op,id})\nlet sent=0\nglobalThis.fetch=async (url,r)=>{sent++;assert.equal(JSON.parse(r.body).subject,"A & B Roofing + WhoKnowsAPro.com");return Response.json({id:"fake"})}\nawait new Promise(r=>setTimeout(r,300))\nassert.equal(await work(),1)\nassert.equal(await work(),0)\nassert.equal(sent,1)\nconst j=await sqlOne("SELECT * FROM crm_job WHERE provider=\'fake\'")\nconst raw=JSON.stringify({type:"email.received",data:{to:[j.id+"@example.invalid"]}})\nconst ts=Math.floor(Date.now()/1000)\nconst h=new Headers({"svix-id":"abc","svix-timestamp":ts,"svix-signature":"v1,"+createHmac("sha256","abc").update("abc."+ts+"."+raw).digest("base64")})\nassert.equal(await webhook(raw+" ",h),401)\nassert.equal(await webhook(raw,h),204)\nassert.equal((await get()).stats.Replies,1)\nassert.equal(await unsubscribe(signed(j.id)+"x"),false)\nassert.equal(await unsubscribe(signed(j.id)),true)\nassert.equal((await get()).audience.count,0)\nawait sqlRun("INSERT INTO businesses(id,name,slug,main_slug,region,trade,location,website,owner_email,approved,updated_at) VALUES(\'fixture0\',\'A & B Roofing\',\'fixture0\',\'fixture\',\'pensacola-fl\',\'roofing\',\'\',\'\',\'admin@example.invalid\',1,1)")\nawait act({op:"trial",id:"fixture"})\nconst tier=async()=> (await withFounding([{main_slug:"fixture",tier:"free"}]))[0].tier\nassert.equal(await tier(),"enhanced")\nawait sqlRun("UPDATE crm_trial SET expiry=1")\nassert.equal(await tier(),"free")\nawait sqlRun("INSERT INTO subscriptions(id,business_id,business_slug,stripe_customer_id,plan,status,created_at,updated_at) VALUES(\'test\',\'fixture0\',\'fixture\',\'fake\',\'featured\',\'active\',1,1)")\nassert.equal((await get()).stats["MRR \u00b7 list price"],"$99")\nconsole.log("integration passed")\nconst {stripe}=await import(\'./lib/stripe.ts\')\nprocess.env.STRIPE_SECRET_KEY="sk_test_mock"\nstripe().invoices.list=async function*(){yield {id:"in_mock",parent:{subscription_details:{subscription:"test"}},amount_paid:9900,currency:"usd",status_transitions:{paid_at:Math.ceil(Date.now()/1000)}}}\nawait act({op:"sync"})\nawait act({op:"sync"})\nassert.equal((await get()).metrics["Paid invoices \u00b7 gross"],"$99.00")\nimport {channel} from \'./lib/outreach/provider.mjs\'\nimport {audit} from \'./lib/outreach/audit.mjs\'\nconst {contacts}=await (await import(\'./lib/outreach/server.mjs\')).data()\nassert.ok(audit(contacts).includes(\"Pensacola\"))\nconst bx=\"other\"\nawait act({op:\"contact\",id:bx,value:{email:\"trade@example.invalid\",verified:\"2026-01-01\",source:\"https://example.invalid\",consent:[]}})\nconst p={type:\"prospecting\",priority:true}\nassert.equal((await dashboard({f:p})).audience.count,0)\nawait act({op:\"call\",id:bx,note:\"Reached owner. No consent given.\"})\nawait act({op:\"businessReview\",id:bx,email:\"trade@example.invalid\",us:true,basis:\"Fixture review of US business scope.\"})\nassert.equal(channel(\"prospecting\").ready,false)\nObject.assign(process.env,{B2B_PROVIDER:\"resend\",B2B_VENDOR:\"mock\",B2B_URL:\"https://test.invalid/api\",B2B_POLICY:\"reviewed\",B2B_KEY:\"test-only\",B2B_FROM:\"business@example.invalid\",B2B_INBOUND:\"reply.example.invalid\",B2B_WEBHOOK:\"w\".repeat(40)})\nassert.equal(channel(\"prospecting\").ready,false)\nprocess.env.B2B_PROVIDER=\"gateway\"\nassert.equal(channel(\"prospecting\").ready,true)\nlet view=await dashboard({f:p})\nassert.equal(view.audience.count,1)\nassert.equal((await get()).audience.count,0)\nawait act({op:\"draft\",name:\"Prospecting\",start:Date.now()+50,f:p,digest:view.audience.digest})\nconst k=(await dashboard({f:p})).reports[0].id\nconst checked=await act({op:\"review\",id:k})\nassert.equal(checked.messages.length,1)\nawait act({op:\"approve\",id:k})\nlet called=0\nglobalThis.fetch=async (url,req)=>{\n assert.equal(url,\"https://test.invalid/api\")\n const message=JSON.parse(req.body)\n assert.equal(message.purpose,\"prospecting\")\n assert.equal(message.from,\"Mark | WhoKnowsAPro.com <business@example.invalid>\")\n assert.equal(message.subject,\"Other + WhoKnowsAPro.com\")\n called++\n return Response.json({id:\"accepted\"})\n}\nawait new Promise(r=>setTimeout(r,100))\nawait work()\nassert.equal(called,1)\nconst body=JSON.stringify({event:\"complained\",receipt:\"accepted\",id:\"evt1\"})\nconst stamp=Math.floor(Date.now()/1000)\nconst sig=createHmac(\"sha256\",process.env.B2B_WEBHOOK).update(stamp+\".\"+body).digest(\"base64url\")\nconst headers=new Headers({\"x-crm-channel\":\"prospecting\",\"x-crm-timestamp\":stamp,\"x-crm-signature\":sig})\nassert.equal(await webhook(body+\"!\",headers),401)\nassert.equal(await webhook(body,headers),204)\nassert.equal(await webhook(body,headers),204)\nassert.equal((await sqlOne(\"SELECT count(*) n FROM crm_block WHERE reason=\'complained\'\")).n,1)\nconsole.log(\"Purpose separation, provider, call, preview and complaint tests passed\")\nawait act({op:"stop"})\nassert.equal((await get()).cfg.paused,true)\nassert.equal((await dashboard({f},true)).stats.Sent,"\u2014")\nconsole.log("Stripe fixture, emergency stop, preview isolation passed")',
  );
  execFileSync(process.execPath, ["--import", "tsx", "test.mjs"], {
    cwd: tmp,
    stdio: "inherit",
    env: {
      PATH: process.env.PATH,
      TURSO_DATABASE_URL: "file:fixture.db",
      CRM_ENABLED: "true",
      CRM_TRIALS: "tested",
      OUTREACH_SECRET: "x".repeat(40),
      OUTREACH_ADDRESS: "Local test only",
      OUTREACH_FROM: "test@example.invalid",
    },
  });
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

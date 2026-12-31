import {
  mkdtempSync,
  mkdirSync,
  copyFileSync,
  writeFileSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
// Run only a disposable libSQL fixture, without inheriting any service configuration.
const tmp = mkdtempSync(resolve(".outreach-test-"));
try {
  for (const dir of ["lib", "lib/outreach", "lib/website-studio", "db", "data"])
    mkdirSync(tmp + "/" + dir);
  for (const file of [
    "lib/website-studio/core.mjs",
    "lib/website-studio/designs.mjs",
    "lib/website-studio/images.mjs",
    "lib/website-studio/server.mjs",
    "db/runtime.ts",
    "db/setup.ts",
    "lib/business-profile.ts",
    "lib/stripe.ts",
    "data/catalog.ts",
    "data/profile-pilot.ts",
    ...[
      "audit",
      "automation",
      "schedule",
      "bavimail",
      "self-test",
      "delivery",
      "provider",
      "prospects",
      "site-check",
      "model",
      "server",
      "schema",
    ].map((n) => "lib/outreach/" + n + ".mjs"),
  ])
    copyFileSync(file, tmp + "/" + file);
  writeFileSync(
    tmp + "/tsconfig.json",
    JSON.stringify({
      compilerOptions: { baseUrl: ".", paths: { "@/*": ["./*"] } },
    }),
  );
  writeFileSync(tmp + "/data/marine.ts", "export const marineListings=[]");
  // Match the synthetic directory below without importing real business contact data.
  writeFileSync(tmp + "/data/profile-evidence.json", "{}");
  writeFileSync(tmp + "/data/verified-public-contacts.json", "{}");
  writeFileSync(
    tmp + "/data/excluded-businesses.ts",
    "export function isExcludedWebsite(){return false}",
  );
  writeFileSync(
    tmp + "/data/directory.ts",
    "export const directorySeed=Array.from({length:3},(_,i)=>({id:'fixture'+i,slug:'fixture'+i,mainSlug:i<2?'fixture':'other',name:i<2?'A & B Roofing':'Other',website:'',region:i===1?'pace-fl':'pensacola-fl',trade:'roofing',location:'',summary:'',sourceUrl:null,sourceVerifiedAt:null,publicEmail:'test@example.invalid',emailSourceUrl:'fixture',emailVerifiedAt:'2026-01-01',is_test:0}))\n",
  );
  for (const fixture of ["outreach", "bavimail", "website-studio"]) {
    writeFileSync(
      tmp + "/test.mjs",
      readFileSync("scripts/" + fixture + "-fixture.mjs", "utf8"),
    );
    execFileSync(process.execPath, ["--import", "tsx", "test.mjs"], {
      cwd: tmp,
      stdio: "inherit",
      env: {
        PATH: process.env.PATH,
        TURSO_DATABASE_URL: "file:" + fixture + ".db",
        CRM_ENABLED: "true",
        CRM_TRIALS: "tested",
        OUTREACH_SECRET: "x".repeat(40),
        OUTREACH_ADDRESS: "Local test only",
        OUTREACH_FROM: "test@example.invalid",
      },
    });
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

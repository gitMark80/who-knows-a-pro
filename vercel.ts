// This repository also deploys to a second project. Only the production
// directory project can schedule email. Each route still checks the local
// weekday, time, credential and the CRM release settings on every invocation.
const primary = process.env.VERCEL_PROJECT_ID === "prj_f0zwtyQBo9GkNQQSvnv4e3gCD8FC";
if (process.env.B2B_AUTOMATION && process.env.VERCEL_ENV === "production" && !primary)
  throw new Error("The outreach scheduler requires the primary directory project");

export const config = {
  crons: primary ? [
    { path: "/api/outreach/prepare", schedule: "*/10 11-14 * * 1-6" },
    { path: "/api/outreach/cron", schedule: "*/10 14-22 * * 1-6" },
    // 5:15/5:35 p.m. Central, after delivery closes; local-time guard deduplicates.
    { path: "/api/outreach/report", schedule: "15,35 22,23 * * 1-6" },
    { path: "/api/website-studio/cron", schedule: "0 13,14 * * 1-6" },
    { path: "/api/website-studio/image-cron", schedule: "*/10 13-16 * * 1-6" },
  ] : [],
};
console.log("Outreach schedules registered for this configuration", config.crons.length);

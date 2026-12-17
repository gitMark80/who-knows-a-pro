import { currentAdminEmail } from "@/db/auth";
import { redirect } from "next/navigation";
import Workspace from "./workspace";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Sales & outreach",
  robots: { index: false, follow: false },
};
export default async function Page({ searchParams }) {
  if (!(await currentAdminEmail())) redirect("/admin");
  const { tab } = await searchParams;
  return <Workspace openSettings={tab === "settings"} openProspects={tab === "prospecting"} />;
}

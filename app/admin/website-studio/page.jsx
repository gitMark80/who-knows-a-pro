import { currentAdminEmail } from "@/db/auth";
import { redirect } from "next/navigation";
import Studio from "./studio";
export const dynamic = "force-dynamic";
export const metadata={title:"Website Studio",robots:{index:false,follow:false}};
export default async function Page() {
  if (!(await currentAdminEmail())) redirect("/admin");
  return <Studio/>;
}

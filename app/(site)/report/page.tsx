import { redirect } from "next/navigation";

/** There is no list at this address. The list is the research history. */
export default function ReportIndexPage() {
  redirect("/reports");
}

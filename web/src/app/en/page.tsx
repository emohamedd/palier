import { redirect } from "next/navigation";
import Landing from "@/components/landing";
import { isDemo } from "@/lib/demo";
export const dynamic = "force-dynamic";
export const metadata = { title: { absolute: "Palier, the manual that answers the technician" }, description: "Palier reads your machine manuals and shows the manufacturer's sentence, the page and the highlighted passage.", alternates: { languages: { fr: "/", en: "/en" } } };
export default async function Page() { if (!(await isDemo())) redirect("/app"); return <Landing lang="en" />; }

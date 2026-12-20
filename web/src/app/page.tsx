import { redirect } from "next/navigation";
import Landing from "@/components/landing";
import { isDemo } from "@/lib/demo";
export const dynamic = "force-dynamic";
export const metadata = { alternates: { languages: { fr: "/", en: "/en" } } };
export default async function Page() { if (!(await isDemo())) redirect("/app"); return <Landing lang="fr" />; }

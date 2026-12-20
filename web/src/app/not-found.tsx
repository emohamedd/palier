import { Bearing } from "@/components/brand";
export default function NotFound() {
  return <main className="grid min-h-dvh place-items-center p-6 text-center"><div className="max-w-md"><Bearing size={90} total={8} done={0} tone="#5f7150" /><h1 className="mt-6 text-4xl">Cette page n&apos;existe pas</h1><p className="mt-2">This page does not exist.</p><a className="btn btn-main mt-6" href="/app">Atelier</a></div></main>;
}

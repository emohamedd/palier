"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="grid min-h-dvh place-items-center p-6 text-center"><div className="max-w-md"><h1 className="text-3xl">L&apos;écran n&apos;a pas pu s&apos;afficher</h1><p className="mt-2">This screen could not be shown. Rechargez la page pour continuer.</p><button className="btn btn-main mt-6" onClick={reset}>Recharger</button></div></main>;
}

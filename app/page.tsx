export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-10 sm:px-12">
      <header className="flex items-center justify-between border-b border-slate-200 pb-6">
        <span className="text-xl font-bold tracking-tight">Whitecap Teams</span>
        <span className="text-sm text-slate-600">Development preview</span>
      </header>
      <section className="py-20 sm:py-28">
        <p className="mb-5 text-sm font-bold tracking-widest text-teal-700 uppercase">Portal setup</p>
        <h1 className="max-w-2xl text-5xl font-semibold tracking-tight sm:text-7xl">
          Your team workspace is taking shape.
        </h1>
        <p className="mt-8 max-w-xl text-lg leading-8 text-slate-600">
          This preview contains no personal data. Client and employee sign-in
          and the CAP assistant are still in development.
        </p>
      </section>
    </main>
  );
}

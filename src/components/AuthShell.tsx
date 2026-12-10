export function AuthShell({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="relative hidden flex-col justify-between bg-brand p-10 text-white md:flex">
        <div aria-hidden className="absolute inset-y-6 right-5 border-r-2 border-dashed border-thread/70" />
        <p className="text-2xl font-bold">SITR</p>
        <div className="max-w-sm">
          <p className="text-4xl font-semibold leading-tight">Every order from the inbox, written down once.</p>
          <p className="mt-4 text-white/75">Stock, sales, dues and expenses for your page shop, in one ledger.</p>
        </div>
        <p className="text-sm text-white/60">Shop back office</p>
      </aside>
      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <p className="mb-8 text-2xl font-bold text-brand md:hidden">SITR</p>
          <h1 className="text-3xl font-semibold">{title}</h1>
          <p className="mt-2 text-ink-soft">{intro}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </main>
  );
}

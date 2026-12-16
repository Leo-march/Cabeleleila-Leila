export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6 text-slate-900">
      <section className="w-full max-w-lg space-y-3 rounded-2xl bg-white/95 p-8 text-center shadow-lg">
        <p className="text-sm font-semibold uppercase tracking-wide text-amber-800">
          Erro 404
        </p>
        <h1 className="text-3xl font-bold">Página não encontrada</h1>
        <p className="text-slate-700">
          Não encontramos a página que você está procurando.
        </p>
      </section>
    </main>
  );
}
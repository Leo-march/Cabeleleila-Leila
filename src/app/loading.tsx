export default function Loading() {
  return (
    <main
      role="status"
      className="flex min-h-screen items-center justify-center p-6 text-center text-slate-900"
    >
      <section className="w-full max-w-sm space-y-2 rounded-2xl bg-white/95 p-8 shadow-lg">
        <h1 className="text-xl font-bold">Carregando...</h1>
        <p className="text-slate-700">Aguarde um instante.</p>
      </section>
    </main>
  );
}
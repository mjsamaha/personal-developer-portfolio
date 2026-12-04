export default function LoadingPortfolioHome() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-[2.5rem] leading-[1.1] font-semibold tracking-[-0.01em] md:text-5xl">
        Loading portfolio
      </h1>
      <p className="max-w-prose text-muted-foreground">Preparing published profile content…</p>
    </main>
  );
}

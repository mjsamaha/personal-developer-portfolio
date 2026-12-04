export default function LoadingPortfolioHome() {
  return (
    <main className="flex min-h-svh flex-col justify-center">
      <div
        role="status"
        className="mx-auto flex w-full max-w-5xl flex-col items-start gap-3 px-6 py-14"
      >
        <h1 className="text-[2.5rem] leading-[1.05] font-semibold tracking-[-0.01em] text-balance sm:text-5xl">
          Loading portfolio
        </h1>
        <p className="max-w-[60ch] leading-[1.65] text-muted-foreground">
          Preparing published profile content…
        </p>
      </div>
    </main>
  );
}

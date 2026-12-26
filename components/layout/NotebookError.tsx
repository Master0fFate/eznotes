"use client";

export function NotebookError({ retry }: { retry?: () => void }) {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-bgPrimary">
      <div role="alert" className="surface w-full max-w-xl space-y-4 rounded-3xl p-8">
        <h1 className="text-xl font-semibold">Couldn’t open the notebook</h1>
        <p>Allow site storage in this browser and try again. Keep your site data intact so your local notes stay on this device.</p>
        <button className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white" onClick={retry ?? (() => window.location.reload())}>Try again</button>
      </div>
    </main>
  );
}

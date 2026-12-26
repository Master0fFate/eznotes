"use client";

export function NotebookError({ retry }: { retry?: () => void }) {
  return (
    <main className="start-screen">
      <div role="alert">
        <h1>Couldn’t open the notebook</h1>
        <p>Allow site storage in this browser and try again. Keep your site data intact so your local notes stay on this device.</p>
        <button className="primary-btn" onClick={retry ?? (() => window.location.reload())}>Try again</button>
      </div>
    </main>
  );
}

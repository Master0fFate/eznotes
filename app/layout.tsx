import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EzNotes | AI-Powered Knowledge Base",
  description: "Personal knowledge base management with multi-provider AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased text-[var(--text-primary)] bg-[var(--bg-primary)] tracking-[-0.02em]">
        {children}
      </body>
    </html>
  );
}

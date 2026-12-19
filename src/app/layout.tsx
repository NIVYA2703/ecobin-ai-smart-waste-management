import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "EcoBin AI — Smart Waste Management System",
  description: "30-day AI/ML academic project: simulated smart bins, YOLO dumping detection, Leaflet map, Recharts analytics. FastAPI + SQLite backend included.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-100 text-slate-900 antialiased">{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Aurelia Residences | Interactive 360° City View Virtual Tour",
  description:
    "Explore breathtaking 360° panoramic city, harbor, and mountain vistas across multiple residential floors at day, sunset, and night.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#0E1015] text-[#FAFAF7] font-sans">
        {children}
      </body>
    </html>
  );
}

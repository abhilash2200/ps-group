import type { Metadata } from "next";
import "@fontsource/poppins/300.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "./globals.css";
import { DisableContextMenu } from "@/components/DisableContextMenu";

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
    <html lang="en" className="h-full overflow-hidden antialiased">
      <body className="h-full w-full overflow-hidden bg-[#EFECE6] text-[#18191B] font-sans">
        <DisableContextMenu />
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "@fontsource/poppins/300.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "./globals.css";
import { DisableContextMenu } from "@/components/DisableContextMenu";

export const metadata: Metadata = {
  title: "PS Group | Interactive 360° View",
  description:
    "Explore the 360° view from every floor of a PS Group development, by day, at sunset and at night, with nearby landmarks marked.",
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

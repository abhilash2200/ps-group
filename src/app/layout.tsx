import type { Metadata } from "next";
import "@fontsource/poppins/300.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "./globals.css";
import { DisableContextMenu } from "@/components/DisableContextMenu";
import { RouteHistory } from "@/components/site/BackButton";

export const metadata: Metadata = {
  title: { default: "PS Group", template: "%s | PS Group" },
  description:
    "Explore a PS Group development: the 360° view from every floor and the amenities around it on an interactive map.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Browser extensions can inject crxlauncher attributes before hydration.
    <html lang="en" className="h-full overflow-hidden antialiased" suppressHydrationWarning>
      <body className="h-full w-full overflow-hidden bg-[#EFECE6] text-[#18191B] font-sans">
        <DisableContextMenu />
        <RouteHistory />
        {children}
      </body>
    </html>
  );
}

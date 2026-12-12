import "./globals.css";
import vazir from "@/utils/fonts";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "@/context/ThemeContext";
import type { Metadata } from "next";
import { Providers } from "@/context/Providers";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.BASE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "نکست شاپ",
    template: "%s | نکست شاپ",
  },
  description: "خرید آنلاین محصولات با تجربه‌ای ساده و مطمئن در نکست شاپ",
  openGraph: {
    siteName: "نکست شاپ",
    locale: "fa_IR",
    type: "website",
    images: [
      {
        url: "/images/image.JPG",
        width: 1200,
        height: 630,
      },
    ],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body className={`${vazir.className} antialiased`}>
        <Providers>
          <Toaster />
          <ThemeProvider>{children}</ThemeProvider>
        </Providers>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const orbitron = localFont({
  src: "./fonts/orbitron.woff2",
  variable: "--font-orbitron",
  display: "swap",
  weight: "500 900",
});

const shareTechMono = localFont({
  src: "./fonts/share-tech-mono.woff2",
  variable: "--font-digital",
  display: "swap",
  weight: "400",
});

const dseg7 = localFont({
  src: "./fonts/dseg7-classic.woff2",
  variable: "--font-dseg7",
  display: "swap",
  weight: "400",
});

export const metadata: Metadata = {
  title: "CyberHack Timer",
  description: "CyberHack presentation timer",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${orbitron.variable} ${shareTechMono.variable} ${dseg7.variable} h-full antialiased`}
    >
      <body className="min-h-full overflow-x-hidden bg-black text-slate-100">
        {children}
      </body>
    </html>
  );
}

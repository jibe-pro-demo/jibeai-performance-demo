import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const baseUrl = new URL(`${protocol}://${host}`);
  const previewImage = new URL("/og.png", baseUrl).toString();

  return {
    metadataBase: baseUrl,
    title: "JibeAI Performance Intelligence",
    description: "Interactive AI-powered contact center performance insights, impact analysis, coaching opportunities, and transcript review.",
    applicationName: "JibeAI",
    alternates: { canonical: baseUrl },
    robots: { index: true, follow: true },
    icons: {
      icon: "/jibeai-logo.png",
      shortcut: "/jibeai-logo.png",
    },
    openGraph: {
      title: "JibeAI Performance Intelligence",
      description: "Turn contact center conversations into clear performance insights and action.",
      siteName: "JibeAI",
      type: "website",
      url: baseUrl,
      images: [{ url: previewImage, width: 1200, height: 630, alt: "JibeAI Performance Intelligence dashboard" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "JibeAI Performance Intelligence",
      description: "Turn contact center conversations into clear performance insights and action.",
      images: [previewImage],
    },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

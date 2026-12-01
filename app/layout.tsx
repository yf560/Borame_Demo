import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "보라매 로봇 정비 관리",
  description: "RaaS 기반 로봇 자산, 정비, 주행 로그 관리 대시보드",
  icons: { icon: "/favicon.svg" },
  openGraph: { title: "보라매 로봇 정비 관리", description: "RaaS 통합 운영 대시보드", images: ["/og.png"] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}

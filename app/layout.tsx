
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FEniX 年度出席紀錄",
  description: "記錄每一次與 FEniX 相遇的回憶。"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}

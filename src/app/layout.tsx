import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Semikolen | Software Engineering, AI & Tech Education",
  description: "Semikolen is a leading technology agency specializing in bespoke web development, next-generation artificial intelligence, robotics internships, and community tech courses.",
  keywords: ["Semikolen", "Web Development", "AI Solutions", "Internships", "Robotics", "Coding Courses"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <div className="custom-cursor" id="custom-cursor"></div>
        <div className="custom-cursor-ring" id="custom-cursor-ring"></div>
        {children}
      </body>
    </html>
  );
}

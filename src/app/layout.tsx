import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import Sidebar from "../components/sidebar";


const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Cabeleleira Leila",
  description: "Salão de beleza",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    
    <html lang="en" className={`${montserrat.variable}`}>
      <body>
        <div className="flex min-h-screen">
          <Sidebar />
          <main className="w-7/8 p-6">{children}</main>
        </div>
      </body>
    </html>
  );
}

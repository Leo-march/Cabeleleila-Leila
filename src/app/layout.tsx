import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";


const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Cabeleleira Leila",
  description: "Salão de beleza",
};

export const viewport: Viewport = {
  width: 1280,
  initialScale: undefined,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    
    <html lang="pt-BR" className={`${montserrat.variable}`}>
      <body>
          {children}
      </body>
    </html>
  );
}

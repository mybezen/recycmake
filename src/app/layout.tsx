import type { Metadata } from "next";
import "./globals.css";
import { ReMakeProvider } from "@/components/providers/re-make-provider";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "RE:MAKE AI | Waste less. Create more.",
  description: "Upload what you have and discover what you can create.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased font-sans" data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col">
        <ReMakeProvider>
          {children}
          <Toaster theme="light" position="bottom-center" richColors />
        </ReMakeProvider>
      </body>
    </html>
  );
}

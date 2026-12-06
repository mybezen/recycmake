"use client";

import Link from "next/link";
import { Globe2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LandingPage } from "@/components/features/landing-page";
import { useReMake } from "@/components/providers/re-make-provider";
import { copy } from "@/lib/content";

export function LandingRoute() {
  const { language, setLanguage } = useReMake();
  const t = copy[language];
  return (
    <>
      <div className="landing-ticker" aria-hidden="true">
        <div className="landing-ticker-track">
          {[0, 1].map((copyIndex) => (
            <span className="landing-ticker-set" key={copyIndex}>
              {Array.from({ length: 3 }, (_, index) => (
                <span className="landing-ticker-item" key={index}>
                  {language === "id"
                    ? ["Pakai lagi", "Buat hal baru", "Kurangi sisa"][index]
                    : ["Reuse more", "Make something new", "Waste less"][index]}
                  <i aria-hidden="true">✳</i>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
      <header className="site-header">
        <Link className="brand-lockup" href="/">
          <b>
            RE:MAKE <i>AI</i>
          </b>
        </Link>
        <nav className="header-nav" aria-label="Main navigation">
          <a href="#how-it-works">{t.how}</a>
          <a href="#ideas">{t.examples}</a>
        </nav>
        <div className="header-actions">
          <Select
            value={language}
            onValueChange={(value) =>
              value && setLanguage(value as "id" | "en")
            }
          >
            <SelectTrigger className="language-select" aria-label={t.language}>
              <Globe2 />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="id">Bahasa Indonesia</SelectItem>
              <SelectItem value="en">English</SelectItem>
            </SelectContent>
          </Select>
          <Button nativeButton={false} render={<Link href="/workspace" />}>
            {t.getStarted}
          </Button>
        </div>
      </header>
      <LandingPage language={language} />
      <p className="demo-note">{t.demo}</p>
    </>
  );
}

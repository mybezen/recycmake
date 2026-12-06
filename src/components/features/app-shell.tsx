"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Globe2,
  Leaf,
  Recycle,
  Sparkles,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useReMake } from "@/components/providers/re-make-provider";
import { copy } from "@/lib/content";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/workspace", key: "workspace", icon: Sparkles },
  { href: "/projects", key: "projects", icon: Leaf },
  { href: "/community", key: "community", icon: Recycle },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { language, setLanguage } = useReMake();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const t = copy[language];
  const items = navItems.map(({ href, key, icon: Icon }) => (
    <Link
      className={`app-nav-link ${pathname === href || (pathname === "/blueprint" && key === "workspace") ? "active" : ""}`}
      key={href}
      href={href}
      aria-label={t.nav[key]}
      title={sidebarCollapsed ? t.nav[key] : undefined}
    >
      <Icon aria-hidden="true" />
      <span>{t.nav[key]}</span>
      {pathname === href && (
        <motion.span
          className="nav-active-marker"
          layoutId="active-navigation"
          transition={{ duration: 0.2 }}
        />
      )}
    </Link>
  ));

  return (
    <div className="inside-app-root">
      <header className="site-header inside-app">
        <Link className="brand-lockup" href="/">
          <b>
            RE:MAKE <i>AI</i>
          </b>
        </Link>
        <nav className="header-nav" aria-label="Main navigation">
          {items}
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
            <SelectContent
              align="end"
              alignItemWithTrigger={false}
              sideOffset={20}
            >
              <SelectItem value="id">Bahasa Indonesia</SelectItem>
              <SelectItem value="en">English</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </header>
      <div className="app-layout" data-sidebar-collapsed={sidebarCollapsed}>
        <aside
          id="workspace-sidebar"
          className="app-sidebar"
          data-collapsed={sidebarCollapsed}
        >
          <div className="sidebar-heading">
            <span className="sidebar-kicker">YOUR WORKSHOP</span>
            <Button
              className="sidebar-toggle"
              variant="ghost"
              size="icon-sm"
              aria-label={
                sidebarCollapsed
                  ? language === "id"
                    ? "Buka sidebar"
                    : "Expand sidebar"
                  : language === "id"
                    ? "Ciutkan sidebar"
                    : "Collapse sidebar"
              }
              aria-expanded={!sidebarCollapsed}
              aria-controls="workspace-sidebar"
              title={
                sidebarCollapsed
                  ? language === "id"
                    ? "Buka sidebar"
                    : "Expand sidebar"
                  : language === "id"
                    ? "Ciutkan sidebar"
                    : "Collapse sidebar"
              }
              onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
            >
              {sidebarCollapsed ? <ChevronRight /> : <ChevronLeft />}
            </Button>
          </div>
          {items}
          <div className="sidebar-note">
            <Leaf />
            <p>
              {language === "id"
                ? "Setiap material punya kemungkinan baru."
                : "Every material has another possibility."}
            </p>
          </div>
        </aside>
        <main className="app-main">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              className="route-content"
              initial={{ opacity: 0, transform: "translateY(12px)" }}
              animate={{ opacity: 1, transform: "translateY(0px)" }}
              exit={{ opacity: 0, transform: "translateY(-8px)" }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
        <nav className="mobile-bottom-nav" aria-label="Main navigation">
          {items}
        </nav>
      </div>
    </div>
  );
}

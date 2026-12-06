"use client";

import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Leaf,
  Recycle,
  Sparkles,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { ThreeModel } from "@/components/features/three-model";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Language } from "@/lib/content";
import { copy, exampleIdeas } from "@/lib/content";

export function LandingPage({ language }: { language: Language }) {
  const t = copy[language];
  const features = [
    {
      icon: Camera,
      title: language === "id" ? "Kenali bahan" : "Identify materials",
      text:
        language === "id"
          ? "Mulai dari foto bahan yang kamu punya."
          : "Start with a photo of what you already have.",
    },
    {
      icon: Sparkles,
      title: language === "id" ? "Temukan ide" : "Find an idea",
      text:
        language === "id"
          ? "Pilih proyek sesuai budget dan kemampuan."
          : "Choose projects that fit your budget and skills.",
    },
    {
      icon: Leaf,
      title: language === "id" ? "Buat dengan panduan" : "Make with a guide",
      text:
        language === "id"
          ? "Ikuti langkah dan lihat perkiraan dampaknya."
          : "Follow steps and see the estimated impact.",
    },
  ];
  return (
    <div className="landing-page">
      <section className="landing-hero">
        <motion.div
          className="hero-copy"
          initial={{ opacity: 0, transform: "translateY(18px)" }}
          animate={{ opacity: 1, transform: "translateY(0px)" }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
        >
          <div className="eyebrow">
            RE:MAKE AI <span className="eyebrow-dot" /> UPCYCLE WITH INTENTION
          </div>
          <h1>{t.startTitle}</h1>
          <p>{t.startText}</p>
          <div className="hero-actions">
            <Button
              nativeButton={false}
              render={<Link href="/workspace" />}
              size="lg"
            >
              {t.getStarted}
              <ArrowRight />
            </Button>
            <a href="#how-it-works">
              {language === "id" ? "Lihat cara kerja" : "See how it works"}
              <ArrowDown />
            </a>
          </div>
        </motion.div>
        <motion.div
          className="hero-art"
          initial={{ opacity: 0, transform: "scale(0.97)" }}
          animate={{ opacity: 1, transform: "scale(1)" }}
          transition={{ duration: 0.3, delay: 0.08, ease: [0.23, 1, 0.32, 1] }}
        >
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <span className="hero-art-label">
            {language === "id" ? "GESER UNTUK MEMUTAR" : "DRAG TO ROTATE"}
          </span>
          <ThreeModel
            className="hero-arrow-model"
            style={{ inset: "8% 17%" }}
            src="/models/3darrow.glb"
            interactive
            label={
              language === "id"
                ? "Model panah daur ulang 3D. Geser untuk memutar."
                : "3D recycling arrows. Drag to rotate."
            }
            fallback={<Recycle className="hero-arrow-fallback" aria-hidden="true" />}
          />
          <svg
            className="arrow-orbit-copy"
            viewBox="0 0 360 360"
            aria-hidden="true"
          >
            <defs>
              <path
                id="arrow-orbit-path"
                d="M 180,180 m -151,0 a 151,151 0 1,1 302,0 a 151,151 0 1,1 -302,0"
              />
            </defs>
            <text>
              <textPath href="#arrow-orbit-path">
                REUSE • REIMAGINE • RECREATE • GIVE MATERIALS A SECOND LIFE
                •{" "}
              </textPath>
            </text>
          </svg>
          <div className="hero-note">
            <Sparkles />
            <span>
              {language === "id"
                ? "Beri bahanmu hidup kedua"
                : "Give materials a second life"}
            </span>
          </div>
          <span className="hero-art-index">01 — RE:USE</span>
        </motion.div>
        <div className="hero-bottom">
          <span>01 — 03</span>
          <span>
            {language === "id"
              ? "Dibuat untuk bahan yang sudah ada"
              : "Made for what you already have"}
          </span>
          <span>
            SCROLL TO EXPLORE <ArrowDown />
          </span>
        </div>
      </section>
      <section className="feature-section" id="how-it-works">
        <div className="section-heading">
          <div>
            <p className="eyebrow">A SMALLER FOOTPRINT, A BIGGER IMAGINATION</p>
            <h2>{t.how}</h2>
          </div>
          <p>
            {language === "id"
              ? "Satu alur sederhana untuk mengubah material sisa jadi barang yang berguna."
              : "One simple flow to turn leftover materials into something useful."}
          </p>
        </div>
        <div className="feature-grid">
          {features.map(({ icon: Icon, title, text }, index) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, transform: "translateY(12px)" }}
              whileInView={{ opacity: 1, transform: "translateY(0px)" }}
              viewport={{ once: true, amount: 0.15, margin: "0px 0px -8% 0px" }}
              transition={{
                duration: 0.24,
                delay: index * 0.06,
                ease: [0.23, 1, 0.32, 1],
              }}
            >
              <Card className="feature-card">
                <CardContent>
                  <span className="feature-icon">
                    <Icon />
                  </span>
                  <span className="feature-number">0{index + 1}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>
      <section className="ideas-section" id="ideas">
        <div className="section-heading">
          <div>
            <p className="eyebrow">
              {language === "id"
                ? "MULAI DARI SEKITARMU"
                : "START WITH WHAT'S AROUND YOU"}
            </p>
            <h2>{t.examples}</h2>
          </div>
          <Button
            nativeButton={false}
            variant="ghost"
            render={<Link href="/workspace" />}
          >
            {t.getStarted}
            <ArrowUpRight />
          </Button>
        </div>
        <div className="sample-grid">
          {exampleIdeas.map((idea, index) => (
            <motion.div
              key={idea.id}
              initial={{ opacity: 0, transform: "translateY(12px)" }}
              whileInView={{ opacity: 1, transform: "translateY(0px)" }}
              viewport={{ once: true, amount: 0.15, margin: "0px 0px -8% 0px" }}
              transition={{
                duration: 0.24,
                delay: index * 0.06,
                ease: [0.23, 1, 0.32, 1],
              }}
            >
              <Card className={`sample-card sample-${idea.id}`}>
                <CardContent>
                  <div className="sample-art">
                    <span>0{index + 1}</span>
                    {idea.id === "planter" ? (
                      <Leaf />
                    ) : idea.id === "organizer" ? (
                      <Recycle />
                    ) : (
                      <Sparkles />
                    )}
                  </div>
                  <div className="sample-caption">
                    <div>
                      <p>{idea.category}</p>
                      <h3>{idea.title[language]}</h3>
                    </div>
                    <ArrowUpRight />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>
      <footer className="site-footer">
        <div className="brand-lockup">
          <b>RE:MAKE AI</b>
        </div>
        <p>Waste less. Create more.</p>
        <span>© RE:MAKE AI</span>
      </footer>
    </div>
  );
}

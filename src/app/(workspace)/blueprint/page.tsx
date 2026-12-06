"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BlueprintEditor } from "@/components/features/blueprint-editor";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useReMake } from "@/components/providers/re-make-provider";
import { copy } from "@/lib/content";

export default function BlueprintPage() {
  const {
    language,
    blueprint,
    setBlueprint,
    saveProject,
    notify,
    generateBlueprintImage,
  } = useReMake();
  const t = copy[language];
  if (!blueprint)
    return (
      <section className="section-page">
        <div className="section-heading">
          <div>
            <p className="eyebrow">RE:MAKE AI / BLUEPRINT</p>
            <h1>{t.blueprint}</h1>
          </div>
        </div>
        <Card className="empty-state">
          <CardContent>
            <p>
              {language === "id"
                ? "Pilih ide dari AI Workspace untuk membuat blueprint."
                : "Choose an idea from AI Workspace to create a blueprint."}
            </p>
            <Button nativeButton={false} render={<Link href="/workspace" />}>
              {t.nav.workspace}
              <ArrowRight />
            </Button>
          </CardContent>
        </Card>
      </section>
    );
  return (
    <BlueprintEditor
      language={language}
      draft={blueprint}
      onChange={setBlueprint}
      onSave={saveProject}
      onGenerateImage={() => void generateBlueprintImage()}
      onExport={() => {
        notify(t.toastPdf);
        window.setTimeout(() => window.print(), 250);
      }}
    />
  );
}

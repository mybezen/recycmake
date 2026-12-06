"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { ProjectsHub } from "@/components/features/projects-hub";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useReMake } from "@/components/providers/re-make-provider";
import { copy } from "@/lib/content";

export default function ProjectsPage() {
  const { language, project, setProject, shareProject } = useReMake();
  const router = useRouter();
  const t = copy[language];
  if (!project)
    return (
      <section className="section-page">
        <div className="section-heading">
          <div>
            <p className="eyebrow">RE:MAKE AI / PROJECTS</p>
            <h1>{t.projectsTitle}</h1>
          </div>
        </div>
        <Card className="empty-state">
          <CardContent>
            <p>{t.noProjects}</p>
            <Button nativeButton={false} render={<Link href="/workspace" />}>
              {t.nav.workspace}
              <ArrowRight />
            </Button>
          </CardContent>
        </Card>
      </section>
    );
  return (
    <ProjectsHub
      language={language}
      project={project}
      onChange={setProject}
      onShare={shareProject}
      onDelete={() => setProject(null)}
      onNew={() => router.push("/workspace")}
    />
  );
}

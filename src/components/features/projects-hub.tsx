"use client";

import { CheckCircle2, Circle, ImagePlus, Share2, Trash2 } from "lucide-react";
import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Language } from "@/lib/content";
import { copy } from "@/lib/content";
import type { BlueprintDraft } from "@/components/features/blueprint-editor";

export type Project = {
  id: string;
  blueprint: BlueprintDraft;
  createdAt: string;
};

export type CommunitySubmission = {
  displayName: string;
  caption: string;
  image: File;
};

type ProjectsHubProps = {
  language: Language;
  project: Project | null;
  onChange: (project: Project) => void;
  onShare: (project: Project, submission: CommunitySubmission) => Promise<void>;
  onDelete: () => void;
  onNew: () => void;
};

export function ProjectsHub({
  language,
  project,
  onChange,
  onShare,
  onDelete,
  onNew,
}: ProjectsHubProps) {
  const t = copy[language];
  const [shareOpen, setShareOpen] = React.useState(false);
  const [displayName, setDisplayName] = React.useState("");
  const [caption, setCaption] = React.useState("");
  const [image, setImage] = React.useState<File | null>(null);
  const [shareError, setShareError] = React.useState("");
  const [sharing, setSharing] = React.useState(false);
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
            <Button onClick={onNew}>{t.nav.workspace}</Button>
          </CardContent>
        </Card>
      </section>
    );
  const completed = project.blueprint.completed.filter(Boolean).length;
  const projectComplete =
    project.blueprint.completed.length > 0 &&
    project.blueprint.completed.every(Boolean);
  const percent = project.blueprint.completed.length
    ? Math.round((completed / project.blueprint.completed.length) * 100)
    : 0;
  return (
    <section className="section-page">
      <div className="section-heading">
        <div>
          <p className="eyebrow">RE:MAKE AI / PROJECTS</p>
          <h1>{t.projectsTitle}</h1>
          <p className="muted-text">
            {language === "id"
              ? "Lanjutkan langkahmu kapan saja."
              : "Pick up where you left off."}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t.delete}
          onClick={onDelete}
        >
          <Trash2 />
        </Button>
      </div>
      <Card className="project-card">
        <CardHeader>
          <div className="project-title-row">
            <CardTitle>{project.blueprint.title}</CardTitle>
            {projectComplete && <Badge>{t.done}</Badge>}
          </div>
          <Progress value={percent} aria-label={`${t.tracker}: ${percent}%`} />
          <p className="muted-text">
            {percent}% {t.tracker.toLocaleLowerCase()}
          </p>
        </CardHeader>
        <CardContent>
          <div className="project-steps">
            {project.blueprint.steps.map((step, index) => (
              <label className="project-step" key={`${index}-${step}`}>
                <input
                  type="checkbox"
                  checked={project.blueprint.completed[index] ?? false}
                  onChange={() =>
                    onChange({
                      ...project,
                      blueprint: {
                        ...project.blueprint,
                        completed: project.blueprint.completed.map(
                          (value, i) => (i === index ? !value : value),
                        ),
                      },
                    })
                  }
                />
                <span className="step-check-icon">
                  {project.blueprint.completed[index] ? (
                    <CheckCircle2 />
                  ) : (
                    <Circle />
                  )}
                </span>
                <span
                  className={
                    project.blueprint.completed[index] ? "step-finished" : ""
                  }
                >
                  {step}
                </span>
              </label>
            ))}
          </div>
          <label className="notes-field">
            <span>{t.note}</span>
            <Textarea
              rows={4}
              value={project.blueprint.notes}
              onChange={(event) =>
                onChange({
                  ...project,
                  blueprint: {
                    ...project.blueprint,
                    notes: event.target.value,
                  },
                })
              }
            />
          </label>
          <div className="project-actions">
            <Button
              disabled={!projectComplete}
              onClick={() => {
                setCaption(project.blueprint.notes || "");
                setShareError("");
                setShareOpen(true);
              }}
            >
              <Share2 />
              {t.share}
            </Button>
            <span className="muted-text">
              {projectComplete
                ? language === "id"
                  ? "Siap dibagikan"
                  : "Ready to share"
                : language === "id"
                  ? "Selesaikan semua langkah untuk berbagi"
                  : "Complete every step before sharing"}
            </span>
          </div>
        </CardContent>
      </Card>
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {language === "id"
                ? "Bagikan karya selesai"
                : "Share your finished project"}
            </DialogTitle>
            <DialogDescription>
              {language === "id"
                ? "Foto akan terlihat oleh semua orang di komunitas. Jangan sertakan wajah, alamat, atau info pribadi."
                : "Your photo will be visible to everyone in the community. Keep faces and personal details out of it."}
            </DialogDescription>
          </DialogHeader>
          <form
            className="community-share-form"
            onSubmit={async (event) => {
              event.preventDefault();
              if (!project || !image)
                return setShareError(
                  language === "id"
                    ? "Pilih foto hasil akhir dulu."
                    : "Choose a photo of your finished project.",
                );
              setSharing(true);
              setShareError("");
              try {
                await onShare(project, { displayName, caption, image });
                setShareOpen(false);
              } catch (error) {
                setShareError(
                  error instanceof Error
                    ? error.message
                    : "Could not share this project.",
                );
              } finally {
                setSharing(false);
              }
            }}
          >
            <label className="notes-field">
              <span>
                {language === "id" ? "Nama tampilan" : "Display name"}
              </span>
              <Input
                required
                minLength={2}
                maxLength={40}
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                autoComplete="nickname"
              />
            </label>
            <label className="notes-field">
              <span>
                {language === "id" ? "Cerita karya" : "About your project"}
              </span>
              <Textarea
                required
                minLength={8}
                maxLength={500}
                rows={3}
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
              />
            </label>
            <label className="community-image-input">
              <ImagePlus aria-hidden="true" />
              <span>
                {image?.name ??
                  (language === "id"
                    ? "Pilih foto akhir · JPG, PNG, WebP · maks. 5 MB"
                    : "Choose final photo · JPG, PNG, WebP · max 5 MB")}
              </span>
              <Input
                required
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  setImage(file && file.size <= 5 * 1024 * 1024 ? file : null);
                  setShareError(
                    file && file.size > 5 * 1024 * 1024
                      ? language === "id"
                        ? "Ukuran foto maksimal 5 MB."
                        : "Photo must be 5 MB or smaller."
                      : "",
                  );
                }}
              />
            </label>
            {shareError && (
              <p role="alert" className="community-form-error">
                {shareError}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShareOpen(false)}
              >
                {language === "id" ? "Batal" : "Cancel"}
              </Button>
              <Button type="submit" disabled={sharing}>
                {sharing
                  ? language === "id"
                    ? "Mengunggah…"
                    : "Uploading…"
                  : language === "id"
                    ? "Bagikan ke komunitas"
                    : "Share with community"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}

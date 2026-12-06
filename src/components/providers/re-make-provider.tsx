"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { MotionConfig } from "motion/react";
import { toast } from "sonner";
import {
  makeBlueprint,
  type BlueprintDraft,
} from "@/components/features/blueprint-editor";
import type { Project } from "@/components/features/projects-hub";
import type { Idea, Language } from "@/lib/content";
import { copy } from "@/lib/content";
import type { PhotoAsset } from "@/components/features/workspace-flow";
import type { CommunitySubmission } from "@/components/features/projects-hub";

type ReMakeContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  blueprint: BlueprintDraft | null;
  setBlueprint: (blueprint: BlueprintDraft | null) => void;
  project: Project | null;
  setProject: (project: Project | null) => void;
  photos: PhotoAsset[];
  setPhotos: (photos: PhotoAsset[]) => void;
  chooseIdea: (idea: Idea) => void;
  saveProject: () => void;
  shareProject: (
    project: Project,
    submission: CommunitySubmission,
  ) => Promise<void>;
  notify: (message: string) => void;
};

const ReMakeContext = createContext<ReMakeContextValue | null>(null);
const STORAGE_KEY = "remake-demo-v1";

export function ReMakeProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [language, setLanguage] = useState<Language>("id");
  const [blueprint, setBlueprint] = useState<BlueprintDraft | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [photos, setPhotos] = useState<PhotoAsset[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const photosRef = useRef(photos);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const data = JSON.parse(saved) as {
            blueprint?: BlueprintDraft | null;
            project?: Project | null;
          };
          setBlueprint(data.blueprint ?? null);
          setProject(data.project ?? null);
        }
      } catch {
        toast.error("Local data could not be loaded.");
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (hydrated)
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          blueprint,
          project,
        }),
      );
  }, [blueprint, hydrated, project]);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(
    () => () =>
      photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.url)),
    [],
  );

  const value = useMemo<ReMakeContextValue>(
    () => ({
      language,
      setLanguage,
      blueprint,
      setBlueprint,
      project,
      setProject,
      photos,
      setPhotos,
      chooseIdea: (idea) => {
        setBlueprint(makeBlueprint(idea, language));
        router.push("/blueprint");
      },
      saveProject: () => {
        if (!blueprint) return;
        const saved: Project = {
          id: project?.id ?? crypto.randomUUID(),
          blueprint,
          createdAt: project?.createdAt ?? new Date().toISOString(),
        };
        setProject(saved);
        toast.success(copy[language].toastSaved);
        router.push("/projects");
      },
      shareProject: async (shared, submission) => {
        const form = new FormData();
        form.set("title", shared.blueprint.title);
        form.set("caption", submission.caption);
        form.set("displayName", submission.displayName);
        form.set("category", shared.blueprint.category);
        form.set("difficulty", shared.blueprint.difficulty);
        form.set("image", submission.image);
        const response = await fetch("/api/v1/community/posts", {
          method: "POST",
          body: form,
        });
        const result = await response.json();
        if (!response.ok)
          throw new Error(
            language === "id" &&
              result.error?.code === "COMMUNITY_NOT_CONFIGURED"
              ? "Penyimpanan komunitas belum disiapkan. Tambahkan DATABASE_URL dan BLOB_READ_WRITE_TOKEN, lalu jalankan migrasi database."
              : (result.error?.message ?? "Could not share this project."),
          );
        toast.success(
          language === "id" ? "Karya berhasil dibagikan." : "Project shared.",
        );
        router.push("/community");
      },
      notify: (message) => toast.error(message),
    }),
    [blueprint, language, photos, project, router],
  );

  return (
    <MotionConfig reducedMotion="user">
      <ReMakeContext.Provider value={value}>{children}</ReMakeContext.Provider>
    </MotionConfig>
  );
}

export function useReMake() {
  const context = useContext(ReMakeContext);
  if (!context) throw new Error("useReMake must be used inside ReMakeProvider");
  return context;
}

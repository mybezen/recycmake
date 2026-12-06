"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Flower2,
  ImagePlus,
  LoaderCircle,
  Package,
  Plus,
  Recycle,
  ScanSearch,
  ShoppingBag,
  Sparkles,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { motion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import type { Idea, Language, Material } from "@/lib/content";
import { copy } from "@/lib/content";
import {
  analysisApiResponseSchema,
  apiErrorSchema,
  ideasApiResponseSchema,
} from "@/lib/schemas/ai";
import { CameraCapture } from "@/components/features/camera-capture";

export type PhotoAsset = { file: File; url: string };
type WorkspaceProps = {
  language: Language;
  photos: PhotoAsset[];
  onPhotosChange: (photos: PhotoAsset[]) => void;
  onChooseIdea: (idea: Idea) => Promise<void>;
  notify: (message: string) => void;
};

const steps = ["upload", "result", "preferences", "ideas"] as const;
const iconByStep = [ImagePlus, ScanSearch, SlidersHorizontal, Check];

export function WorkspaceFlow({
  language,
  photos,
  onPhotosChange,
  onChooseIdea,
  notify,
}: WorkspaceProps) {
  const t = copy[language];
  const pickerRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(0);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [budget, setBudget] = useState(25000);
  const [goal, setGoal] = useState("");
  const [goalMode, setGoalMode] = useState<"custom" | "recommend">("custom");
  const [difficulty, setDifficulty] = useState("Mudah");
  const [experience, setExperience] = useState("Pemula");
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [choosingIdeaId, setChoosingIdeaId] = useState<string | null>(null);

  const addFiles = async (files: FileList | File[]) => {
    const incoming = Array.from(files);
    const valid = incoming.filter(
      (file) =>
        ["image/jpeg", "image/png", "image/webp"].includes(file.type) &&
        file.size <= 5 * 1024 * 1024,
    );
    if (valid.length < incoming.length) notify(t.photoError);
    if (photos.length + valid.length > 3) notify(t.maxPhotos);
    try {
      const next = await Promise.all(
        valid.slice(0, 3 - photos.length).map(async (file) => {
          const compressed = await compressPhoto(file);
          return { file: compressed, url: URL.createObjectURL(compressed) };
        }),
      );
      onPhotosChange([...photos, ...next]);
    } catch {
      notify(t.photoError);
    }
  };

  const removePhoto = (index: number) => {
    URL.revokeObjectURL(photos[index].url);
    onPhotosChange(photos.filter((_, i) => i !== index));
  };

  const analyze = async () => {
    if (!photos.length) return notify(t.emptyPhotos);
    setLoading(true);
    try {
      const form = new FormData();
      form.append("language", language);
      photos.forEach(({ file }) => form.append("photos", file));
      const response = await fetch("/api/v1/generations/analyze", {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(45_000),
      });
      const payload: unknown = await response.json().catch(() => null);
      const result = analysisApiResponseSchema.safeParse(payload);
      if (!response.ok || !result.success)
        throw new Error(getApiError(payload, language, t.cameraError));
      setMaterials(
        result.data.data.materials.map((material) => ({
          ...material,
          id: crypto.randomUUID(),
        })),
      );
      setStep(1);
    } catch (error) {
      notify(error instanceof Error ? error.message : t.cameraError);
    } finally {
      setLoading(false);
    }
  };

  const findIdeas = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/v1/generations/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          goal: goalMode === "custom" ? goal.trim() : t.recommendInstruction,
          budget,
          difficulty,
          experience,
          materials,
        }),
        signal: AbortSignal.timeout(45_000),
      });
      const payload: unknown = await response.json().catch(() => null);
      const result = ideasApiResponseSchema.safeParse(payload);
      if (!response.ok || !result.success)
        throw new Error(getApiError(payload, language, t.generate));
      const localized = (value: string) => ({ id: value, en: value });
      setIdeas(
        result.data.data.ideas.map((idea) => ({
          id: crypto.randomUUID(),
          outputLanguage: language,
          title: localized(idea.product_name),
          description: localized(idea.description),
          category: idea.category,
          difficulty: idea.difficulty,
          minutes: idea.estimated_time_minutes,
          cost: idea.estimated_cost.amount,
          costAssumptions: idea.estimated_cost.assumptions,
          materials: {
            id: idea.materials.map(
              (item) => `${item.name} × ${item.quantity} ${item.unit}`,
            ),
            en: idea.materials.map(
              (item) => `${item.name} × ${item.quantity} ${item.unit}`,
            ),
          },
          tools: { id: idea.tools, en: idea.tools },
          steps: {
            id: idea.steps.map((item) => item.description),
            en: idea.steps.map((item) => item.description),
          },
          dimensions: idea.dimensions,
          safetyNotes: { id: idea.safety_notes, en: idea.safety_notes },
          reused: idea.eco_impact.items_reused,
          co2: idea.eco_impact.co2e_avoided_kg,
          co2Assumptions: idea.eco_impact.assumptions,
        })),
      );
      setStep(3);
    } catch (error) {
      notify(error instanceof Error ? error.message : t.generate);
    } finally {
      setLoading(false);
    }
  };

  const setMaterial = (id: string, patch: Partial<Material>) =>
    setMaterials(
      materials.map((material) =>
        material.id === id ? { ...material, ...patch } : material,
      ),
    );
  const chooseIdea = async (idea: Idea) => {
    setChoosingIdeaId(idea.id);
    try {
      await onChooseIdea(idea);
    } finally {
      setChoosingIdeaId(null);
    }
  };
  const triggerCamera = () => setCameraOpen(true);

  return (
    <div className="workspace-layout">
      <div className="workspace-heading">
        <div>
          <p className="eyebrow">RE:MAKE AI / STUDIO</p>
          <h1>{t.workspaceTitle}</h1>
          <p>{t.workspaceIntro}</p>
        </div>
        <Badge variant="secondary">
          {photos.length}/3 {language === "id" ? "foto" : "photos"}
        </Badge>
      </div>
      <nav
        className="stepper"
        aria-label={language === "id" ? "Tahapan workspace" : "Workspace steps"}
      >
        {steps.map((key, index) => {
          const Icon = iconByStep[index];
          return (
            <button
              key={key}
              className={`step-item ${step === index ? "current" : step > index ? "complete" : ""}`}
              onClick={() =>
                step > index || index === 0 ? setStep(index) : undefined
              }
              aria-current={step === index ? "step" : undefined}
            >
              <span className="step-icon">
                <Icon />
              </span>
              <span className="step-copy">
                <span>
                  {language === "id"
                    ? `Langkah ${index + 1}`
                    : `Step ${index + 1}`}
                </span>
                <b>{t[key]}</b>
              </span>
              {index < steps.length - 1 && <span className="step-line" />}
            </button>
          );
        })}
      </nav>

      <motion.div
        className="workspace-content"
        data-step={step}
        key={step}
        initial={{ opacity: 0, transform: "translateY(10px)" }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      >
        {step === 0 && (
          <>
            <Card className="workspace-card">
              <CardHeader>
                <CardTitle>{t.upload}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="capture-actions">
                  <Button size="lg" onClick={triggerCamera}>
                    <Camera />
                    {t.takePhoto}
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => pickerRef.current?.click()}
                  >
                    <ImagePlus />
                    {t.gallery}
                  </Button>
                  <input
                    ref={pickerRef}
                    className="sr-only"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(event) => {
                      if (event.target.files) void addFiles(event.target.files);
                      event.target.value = "";
                    }}
                  />
                </div>
                <div
                  className="upload-drop"
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    void addFiles(event.dataTransfer.files);
                  }}
                >
                  <ImagePlus aria-hidden="true" />
                  <p>
                    {language === "id"
                      ? "Tarik foto ke sini, atau"
                      : "Drop photos here, or"}{" "}
                    <button
                      className="text-button"
                      onClick={() => pickerRef.current?.click()}
                    >
                      {language === "id" ? "telusuri file" : "browse files"}
                    </button>
                  </p>
                  <small>{t.maxPhotos}</small>
                </div>
                {photos.length > 0 && (
                  <div className="photo-grid">
                    {photos.map((photo, index) => (
                      <motion.figure
                        className="photo-card"
                        key={photo.url}
                        layout
                        initial={{ opacity: 0, transform: "scale(0.96)" }}
                        animate={{ opacity: 1, transform: "scale(1)" }}
                      >
                        <Image
                          src={photo.url}
                          alt={`${language === "id" ? "Foto bahan" : "Material photo"} ${index + 1}`}
                          fill
                          unoptimized
                          sizes="(max-width: 720px) 30vw, 220px"
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="destructive"
                          aria-label={`${t.remove} ${index + 1}`}
                          onClick={() => removePhoto(index)}
                        >
                          <Trash2 />
                        </Button>
                      </motion.figure>
                    ))}
                  </div>
                )}
                <div className="workspace-footer">
                  <p className="muted-text">{t.maxPhotos}</p>
                  <Button
                    onClick={() => void analyze()}
                    disabled={!photos.length || loading}
                  >
                    {loading ? (
                      <LoaderCircle className="spin" />
                    ) : (
                      <ScanSearch />
                    )}
                    {loading ? t.analyzing : t.analyze}
                    <ChevronRight />
                  </Button>
                </div>
              </CardContent>
            </Card>
            <aside className="workspace-sidecar">
              <div className="workspace-sidecar-top">
                <span>
                  {language === "id"
                    ? "MULAI DARI YANG ADA"
                    : "START WITH WHAT YOU HAVE"}
                </span>
                <Sparkles aria-hidden="true" />
              </div>
              <div className="workspace-sidecar-art" aria-hidden="true">
                <span className="sidecar-orbit sidecar-orbit-one" />
                <span className="sidecar-orbit sidecar-orbit-two" />
                <Recycle />
                <span className="sidecar-art-tag">RE:MAKE / 01</span>
              </div>
              <div className="workspace-sidecar-copy">
                <p>
                  {language === "id"
                    ? "Satu foto. Banyak kemungkinan."
                    : "One photo. Plenty of possibilities."}
                </p>
                <span>
                  {language === "id"
                    ? "Botol · Kardus · Kain"
                    : "Bottles · Cardboard · Fabric"}
                </span>
              </div>
              <div className="workspace-sidecar-bottom">
                <span>
                  <b>01</b> {language === "id" ? "KENALI" : "IDENTIFY"}
                </span>
                <span>
                  <b>02</b> {language === "id" ? "RANCANG" : "DESIGN"}
                </span>
                <span>
                  <b>03</b> {language === "id" ? "BUAT" : "MAKE"}
                </span>
              </div>
            </aside>
          </>
        )}

        {step === 1 && (
          <Card className="workspace-card">
            <CardHeader>
              <CardTitle>{t.detected}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="muted-text">
                {language === "id"
                  ? "Periksa nama dan jumlahnya. Kamu bisa mengubah hasil sebelum mencari ide."
                  : "Check the names and quantities. Edit results before looking for ideas."}
              </p>
              <div className="material-list">
                {materials.map((material) => (
                  <div className="material-row" key={material.id}>
                    <div className="material-fields">
                      <Label htmlFor={`material-${material.id}`}>
                        {language === "id" ? "Nama material" : "Material name"}
                      </Label>
                      <Input
                        id={`material-${material.id}`}
                        value={material.name}
                        onChange={(event) =>
                          setMaterial(material.id, { name: event.target.value })
                        }
                      />
                    </div>
                    <div className="quantity-field">
                      <Label htmlFor={`quantity-${material.id}`}>
                        {language === "id" ? "Jumlah" : "Amount"}
                      </Label>
                      <Input
                        id={`quantity-${material.id}`}
                        type="number"
                        min="1"
                        value={material.quantity}
                        onChange={(event) =>
                          setMaterial(material.id, {
                            quantity: Number(event.target.value),
                          })
                        }
                      />
                    </div>
                    <Badge
                      variant={
                        material.confidence < 70 ? "outline" : "secondary"
                      }
                    >
                      {material.confidence}% {t.confidence}
                    </Badge>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={t.remove}
                      onClick={() =>
                        setMaterials(
                          materials.filter((item) => item.id !== material.id),
                        )
                      }
                    >
                      <Trash2 />
                    </Button>
                  </div>
                ))}
              </div>
              <Button
                variant="outline"
                onClick={() =>
                  setMaterials([
                    ...materials,
                    {
                      id: crypto.randomUUID(),
                      name: "",
                      quantity: 1,
                      confidence: 100,
                    },
                  ])
                }
              >
                <Plus />
                {t.addMaterial}
              </Button>
              <div className="workspace-footer">
                <Button variant="outline" onClick={() => setStep(0)}>
                  <ChevronLeft />
                  {t.upload}
                </Button>
                <Button onClick={() => setStep(2)} disabled={!materials.length}>
                  {t.continue}
                  <ChevronRight />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <Card className="workspace-card">
            <CardHeader>
              <CardTitle>{t.preferences}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="preference-grid">
                <div className="preference-field">
                  <Label>
                    {t.budget} · Rp{budget.toLocaleString("id-ID")}
                  </Label>
                  <Slider
                    value={[budget]}
                    onValueChange={(value) =>
                      setBudget(typeof value === "number" ? value : value[0])
                    }
                    min={0}
                    max={100000}
                    step={5000}
                  />
                  <div className="range-labels">
                    <span>Rp0</span>
                    <span>Rp100.000</span>
                  </div>
                </div>
                <fieldset className="preference-field">
                  <legend>{t.goal}</legend>
                  <div
                    className="choice-row"
                    role="group"
                    aria-label={t.goalMode}
                  >
                    <Button
                      type="button"
                      variant={goalMode === "custom" ? "default" : "outline"}
                      aria-pressed={goalMode === "custom"}
                      onClick={() => setGoalMode("custom")}
                    >
                      {t.writeGoal}
                    </Button>
                    <Button
                      type="button"
                      variant={goalMode === "recommend" ? "default" : "outline"}
                      aria-pressed={goalMode === "recommend"}
                      onClick={() => setGoalMode("recommend")}
                    >
                      <Sparkles />
                      {t.recommendGoal}
                    </Button>
                  </div>
                  {goalMode === "custom" ? (
                    <Input
                      id="goal"
                      aria-label={t.goal}
                      placeholder={t.goalPlaceholder}
                      value={goal}
                      onChange={(event) => setGoal(event.target.value)}
                    />
                  ) : (
                    <p className="preference-help">
                      <Sparkles aria-hidden="true" />
                      {t.recommendHelp}
                    </p>
                  )}
                </fieldset>
                <fieldset className="preference-field">
                  <legend>{t.difficulty}</legend>
                  <div className="choice-row">
                    {["Mudah", "Sedang", "Sulit"].map((value) => (
                      <Button
                        key={value}
                        type="button"
                        variant={difficulty === value ? "default" : "outline"}
                        onClick={() => setDifficulty(value)}
                      >
                        {language === "en"
                          ? { Mudah: "Easy", Sedang: "Medium", Sulit: "Hard" }[
                              value
                            ]
                          : value}
                      </Button>
                    ))}
                  </div>
                </fieldset>
                <fieldset className="preference-field">
                  <legend>{t.experience}</legend>
                  <div className="choice-row">
                    {(language === "id"
                      ? ["Pemula", "Menengah", "Mahir"]
                      : ["Beginner", "Intermediate", "Advanced"]
                    ).map((value) => (
                      <Button
                        key={value}
                        type="button"
                        variant={
                          experience === value ||
                          (language === "en" &&
                            experience === "Pemula" &&
                            value === "Beginner")
                            ? "default"
                            : "outline"
                        }
                        onClick={() =>
                          setExperience(
                            language === "en" && value === "Beginner"
                              ? "Pemula"
                              : value,
                          )
                        }
                      >
                        {value}
                      </Button>
                    ))}
                  </div>
                </fieldset>
              </div>
              <div className="workspace-footer">
                <Button variant="outline" onClick={() => setStep(1)}>
                  <ChevronLeft />
                  {t.result}
                </Button>
                <Button
                  onClick={() => void findIdeas()}
                  disabled={
                    loading ||
                    (goalMode === "custom" && !goal.trim()) ||
                    !experience
                  }
                >
                  {loading ? <LoaderCircle className="spin" /> : <ScanSearch />}
                  {loading
                    ? goalMode === "recommend"
                      ? t.generatingRecommendation
                      : t.generating
                    : goalMode === "recommend"
                      ? t.recommendAction
                      : t.generate}
                  <ChevronRight />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 3 && (
          <>
            <div className="idea-heading">
              <div>
                <p className="eyebrow">{t.ideas.toUpperCase()}</p>
                <h2>
                  {language === "id"
                    ? "Pilih yang paling cocok buatmu"
                    : "Pick what works for you"}
                </h2>
              </div>
              <Button variant="outline" onClick={() => setStep(2)}>
                <ChevronLeft />
                {t.preferences}
              </Button>
            </div>
            <div className="idea-grid">
              {ideas.map((idea, index) => (
                <motion.div
                  key={idea.id}
                  layout
                  initial={{ opacity: 0, transform: "translateY(8px)" }}
                  animate={{ opacity: 1, transform: "translateY(0px)" }}
                  transition={{ delay: index * 0.06 }}
                >
                  <Card className="idea-card">
                    <div
                      className={`idea-art art-${idea.id}`}
                      aria-hidden="true"
                    >
                      {idea.id === "planter" ? (
                        <Flower2 />
                      ) : idea.id === "organizer" ? (
                        <Package />
                      ) : (
                        <ShoppingBag />
                      )}
                    </div>
                    <CardHeader>
                      <div className="idea-badges">
                        <Badge>
                          {language === "id"
                            ? idea.difficulty
                            : {
                                Mudah: "Easy",
                                Sedang: "Medium",
                                Sulit: "Hard",
                              }[idea.difficulty]}
                        </Badge>
                        <Badge variant="outline">
                          {idea.minutes} {language === "id" ? "mnt" : "min"}
                        </Badge>
                      </div>
                      <CardTitle>{idea.title[language]}</CardTitle>
                      <p>{idea.description[language]}</p>
                    </CardHeader>
                    <CardContent>
                      <p className="muted-text">
                        <b>{t.combination}:</b>{" "}
                        {idea.materials[language].slice(0, 2).join(" + ")}
                      </p>
                      <p className="muted-text">
                        ≈ Rp{idea.cost.toLocaleString("id-ID")}
                      </p>
                      <Button
                        className="w-full"
                        onClick={() => void chooseIdea(idea)}
                        disabled={choosingIdeaId !== null}
                      >
                        {choosingIdeaId === idea.id ? (
                          <LoaderCircle className="spin" />
                        ) : (
                          <Sparkles />
                        )}
                        {choosingIdeaId === idea.id
                          ? t.creatingBlueprint
                          : t.chooseIdea}
                        <ChevronRight />
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
              {ideas.length === 0 && (
                <Card className="empty-state">
                  <p>
                    {language === "id"
                      ? "Belum ada ide yang sesuai budget. Naikkan budget untuk melihat opsi lain."
                      : "No ideas fit this budget. Increase it to see more options."}
                  </p>
                </Card>
              )}
            </div>
          </>
        )}
      </motion.div>
      <CameraCapture
        open={cameraOpen}
        onOpenChange={setCameraOpen}
        onCapture={(file) => void addFiles([file])}
        copy={{
          title: t.takePhoto,
          description: t.workspaceIntro,
          permission: t.cameraError,
          retry: language === "id" ? "Coba lagi" : "Try again",
          capture: language === "id" ? "Ambil foto" : "Capture photo",
          cancel: language === "id" ? "Tutup" : "Close",
        }}
      />
    </div>
  );
}

async function compressPhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.82),
  );
  if (!blob || blob.size > 5 * 1024 * 1024)
    throw new Error("Could not compress this photo.");
  return new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), {
    type: "image/jpeg",
  });
}

function getApiError(payload: unknown, language: Language, fallback: string) {
  const result = apiErrorSchema.safeParse(payload);
  if (!result.success) return fallback;
  const messages = copy[language];
  switch (result.data.error.code) {
    case "AI_NOT_CONFIGURED":
      return messages.aiNotConfigured;
    case "SERVICE_NOT_CONFIGURED":
      return messages.serviceNotConfigured;
    case "RATE_LIMITED":
      return messages.rateLimited;
    case "UPLOAD_INVALID":
      return messages.photoError;
    case "VALIDATION_ERROR":
      return messages.validationError;
    default:
      return messages.aiFailed;
  }
}

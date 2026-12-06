"use client";

import { useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  Download,
  GripVertical,
  ImagePlus,
  LoaderCircle,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Idea, Language } from "@/lib/content";
import { copy } from "@/lib/content";

export type BlueprintDraft = {
  language: Language;
  title: string;
  description: string;
  category: string;
  difficulty: Idea["difficulty"];
  minutes: number;
  materials: string[];
  tools: string[];
  steps: string[];
  dimensions: string;
  safetyNotes: string[];
  notes: string;
  cost: number;
  costAssumptions: string;
  reused: number;
  co2: number;
  co2Assumptions: string;
  completed: boolean[];
  imageUrl?: string;
  imageLoading?: boolean;
};

export function makeBlueprint(
  idea: Idea,
  language: Language,
  imageUrl?: string,
): BlueprintDraft {
  const outputLanguage = idea.outputLanguage ?? language;
  return {
    language: outputLanguage,
    title: idea.title[outputLanguage],
    description: idea.description[outputLanguage],
    category: idea.category,
    difficulty: idea.difficulty,
    minutes: idea.minutes,
    materials: [...idea.materials[outputLanguage]],
    tools: [...idea.tools[outputLanguage]],
    steps: [...idea.steps[outputLanguage]],
    dimensions: idea.dimensions ?? "",
    safetyNotes: idea.safetyNotes?.[outputLanguage] ?? [],
    notes: "",
    cost: idea.cost,
    costAssumptions: idea.costAssumptions ?? "",
    reused: idea.reused,
    co2: idea.co2,
    co2Assumptions: idea.co2Assumptions ?? "",
    completed: idea.steps[outputLanguage].map(() => false),
    imageUrl,
  };
}

type BlueprintEditorProps = {
  language: Language;
  draft: BlueprintDraft;
  onChange: (draft: BlueprintDraft) => void;
  onSave: () => void;
  onExport: () => void;
  onGenerateImage: () => void;
};

export function BlueprintEditor({
  language,
  draft,
  onChange,
  onSave,
  onExport,
  onGenerateImage,
}: BlueprintEditorProps) {
  const t = copy[language];
  const [edit, setEdit] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const editList = (
    key: "materials" | "tools" | "steps",
    index: number,
    value: string,
  ) =>
    onChange({
      ...draft,
      [key]: draft[key].map((item, i) => (i === index ? value : item)),
    });
  const remove = (key: "materials" | "tools" | "steps", index: number) =>
    onChange({
      ...draft,
      [key]: draft[key].filter((_, i) => i !== index),
      ...(key === "steps"
        ? { completed: draft.completed.filter((_, i) => i !== index) }
        : {}),
    });
  const moveItem = (
    key: "materials" | "tools" | "steps",
    index: number,
    direction: -1 | 1,
  ) => {
    const next = index + direction;
    if (next < 0 || next >= draft[key].length) return;
    const list = [...draft[key]];
    [list[index], list[next]] = [list[next], list[index]];
    if (key !== "steps") return onChange({ ...draft, [key]: list });
    const completed = [...draft.completed];
    [completed[index], completed[next]] = [completed[next], completed[index]];
    onChange({ ...draft, steps: list, completed });
  };
  const reorder = (
    key: "materials" | "tools" | "steps",
    event: DragEndEvent,
  ) => {
    if (!event.over || event.active.id === event.over.id) return;
    const from = Number(String(event.active.id).split(":")[1]);
    const to = Number(String(event.over.id).split(":")[1]);
    if (
      !Number.isInteger(from) ||
      !Number.isInteger(to) ||
      from < 0 ||
      to < 0 ||
      from >= draft[key].length ||
      to >= draft[key].length
    )
      return;
    const next = arrayMove(draft[key], from, to);
    if (key === "steps")
      onChange({
        ...draft,
        steps: next,
        completed: arrayMove(draft.completed, from, to),
      });
    else onChange({ ...draft, [key]: next });
  };
  const reorderButtons = (
    key: "materials" | "tools" | "steps",
    index: number,
    count: number,
  ) => (
    <div className="reorder-actions">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={language === "id" ? "Pindah ke atas" : "Move up"}
        disabled={index === 0}
        onClick={() => moveItem(key, index, -1)}
      >
        <ArrowUp />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={language === "id" ? "Pindah ke bawah" : "Move down"}
        disabled={index === count - 1}
        onClick={() => moveItem(key, index, 1)}
      >
        <ArrowDown />
      </Button>
    </div>
  );
  const editableList = (
    key: "materials" | "tools" | "steps",
    values: string[],
  ) => (
    <div className="editable-list">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={(event) => reorder(key, event)}
      >
        <SortableContext
          items={values.map((_, index) => `${key}:${index}`)}
          strategy={verticalListSortingStrategy}
        >
          {values.map((value, index) => (
            <SortableBlueprintRow
              key={`${key}-${index}`}
              id={`${key}:${index}`}
              label={`${t[key]} ${index + 1}`}
              disabled={!edit}
            >
              <div className="editable-row">
                {edit ? (
                  <Input
                    aria-label={`${t[key]} ${index + 1}`}
                    value={value}
                    onChange={(event) =>
                      editList(key, index, event.target.value)
                    }
                  />
                ) : (
                  <p>
                    {key === "steps" ? `${index + 1}. ` : ""}
                    {value}
                  </p>
                )}
                {reorderButtons(key, index, values.length)}
                {edit && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t.delete}
                    onClick={() => remove(key, index)}
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
            </SortableBlueprintRow>
          ))}
        </SortableContext>
      </DndContext>
      {edit && (
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            onChange({
              ...draft,
              [key]: [...draft[key], ""],
              ...(key === "steps"
                ? { completed: [...draft.completed, false] }
                : {}),
            })
          }
        >
          <Plus />
          {key === "steps" ? t.addStep : t.addMaterial}
        </Button>
      )}
    </div>
  );

  return (
    <section className="blueprint-page">
      <div className="section-heading">
        <div>
          <p className="eyebrow">RE:MAKE AI / BLUEPRINT</p>
          <h1>{t.blueprint}</h1>
          <p className="muted-text">
            {language === "id"
              ? "Panduan yang bisa kamu sesuaikan sebelum mulai membuat."
              : "A guide you can adjust before you start making."}
          </p>
        </div>
        <Button
          variant={edit ? "outline" : "secondary"}
          onClick={() => setEdit(!edit)}
        >
          {edit
            ? language === "id"
              ? "Selesai mengedit"
              : "Done editing"
            : language === "id"
              ? "Edit blueprint"
              : "Edit blueprint"}
        </Button>
      </div>
      <Card className="blueprint-image-card">
        <div className="blueprint-image-stage">
          {draft.imageUrl ? (
            <Image
              src={draft.imageUrl}
              alt={`${t.blueprintImage}: ${draft.title}`}
              fill
              unoptimized
              sizes="(max-width: 700px) 100vw, 900px"
              className="blueprint-ai-image"
            />
          ) : (
            <div
              className="blueprint-image-empty"
              role={draft.imageLoading ? "status" : undefined}
            >
              {draft.imageLoading ? (
                <LoaderCircle className="spin" aria-hidden="true" />
              ) : (
                <ImagePlus aria-hidden="true" />
              )}
              <span>
                {draft.imageLoading
                  ? t.blueprintImageLoading
                  : t.blueprintImage}
              </span>
            </div>
          )}
        </div>
        <CardContent className="blueprint-image-actions">
          <p>{t.blueprintImage}</p>
          <Button
            variant="outline"
            onClick={onGenerateImage}
            disabled={draft.imageLoading}
          >
            {draft.imageLoading ? (
              <LoaderCircle className="spin" />
            ) : (
              <ImagePlus />
            )}
            {draft.imageLoading
              ? t.blueprintImageLoading
              : draft.imageUrl
                ? t.blueprintImageAgain
                : t.blueprintImageCreate}
          </Button>
        </CardContent>
      </Card>
      <Card className="blueprint-title-card">
        <CardContent className="blueprint-title-content">
          <div>
            <Label htmlFor="blueprint-title">
              {language === "id" ? "Nama proyek" : "Project name"}
            </Label>
            {edit ? (
              <Input
                id="blueprint-title"
                value={draft.title}
                onChange={(event) =>
                  onChange({ ...draft, title: event.target.value })
                }
              />
            ) : (
              <h2>{draft.title}</h2>
            )}
            <p className="blueprint-description">{draft.description}</p>
            <p className="blueprint-dimensions">
              <b>{t.dimensions}:</b>{" "}
              {edit ? (
                <Input
                  aria-label={t.dimensions}
                  value={draft.dimensions}
                  onChange={(event) =>
                    onChange({ ...draft, dimensions: event.target.value })
                  }
                />
              ) : (
                draft.dimensions ||
                (language === "id"
                  ? "Sesuaikan dengan bahan yang tersedia."
                  : "Adapt to the materials you have.")
              )}
            </p>
          </div>
          <div className="estimate-grid">
            <div>
              <span>
                {language === "id" ? "Estimasi waktu" : "Estimated time"}
              </span>
              {edit ? (
                <Input
                  aria-label={
                    language === "id"
                      ? "Estimasi waktu (menit)"
                      : "Estimated time (minutes)"
                  }
                  type="number"
                  min="1"
                  value={draft.minutes}
                  onChange={(event) =>
                    onChange({ ...draft, minutes: Number(event.target.value) })
                  }
                />
              ) : (
                <b>
                  {draft.minutes} {language === "id" ? "menit" : "minutes"}
                </b>
              )}
            </div>
            <div>
              <span>{t.estimate}</span>
              {edit ? (
                <Input
                  aria-label={t.estimate}
                  type="number"
                  min="0"
                  value={draft.cost}
                  onChange={(event) =>
                    onChange({ ...draft, cost: Number(event.target.value) })
                  }
                />
              ) : (
                <b>Rp{draft.cost.toLocaleString("id-ID")}</b>
              )}
              {edit && (
                <Input
                  aria-label={
                    language === "id" ? "Asumsi biaya" : "Cost assumptions"
                  }
                  value={draft.costAssumptions}
                  onChange={(event) =>
                    onChange({ ...draft, costAssumptions: event.target.value })
                  }
                />
              )}
            </div>
            <div>
              <span>{t.impact}</span>
              {edit ? (
                <>
                  <Input
                    aria-label={t.reused}
                    type="number"
                    min="0"
                    value={draft.reused}
                    onChange={(event) =>
                      onChange({ ...draft, reused: Number(event.target.value) })
                    }
                  />
                  <Input
                    aria-label={t.co2}
                    type="number"
                    min="0"
                    step="0.1"
                    value={draft.co2}
                    onChange={(event) =>
                      onChange({ ...draft, co2: Number(event.target.value) })
                    }
                  />
                  <Input
                    aria-label={
                      language === "id" ? "Asumsi dampak" : "Impact assumptions"
                    }
                    value={draft.co2Assumptions}
                    onChange={(event) =>
                      onChange({ ...draft, co2Assumptions: event.target.value })
                    }
                  />
                </>
              ) : (
                <b>
                  {draft.reused} {t.reused} ·{" "}
                  {draft.co2.toLocaleString(
                    language === "id" ? "id-ID" : "en-US",
                  )}{" "}
                  {t.co2}
                </b>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
      <div className="blueprint-grid">
        <Card>
          <CardHeader>
            <CardTitle>{t.materials}</CardTitle>
          </CardHeader>
          <CardContent>
            {editableList("materials", draft.materials)}
            <h3>{t.tools}</h3>
            {editableList("tools", draft.tools)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t.steps}</CardTitle>
          </CardHeader>
          <CardContent>
            {editableList("steps", draft.steps)}
            <div className="safety-notes">
              <b>{t.safety}</b>
              {edit ? (
                <Textarea
                  aria-label={t.safety}
                  value={draft.safetyNotes.join("\n")}
                  onChange={(event) =>
                    onChange({
                      ...draft,
                      safetyNotes: event.target.value
                        .split("\n")
                        .filter(Boolean),
                    })
                  }
                />
              ) : (
                <p>
                  {draft.safetyNotes.length
                    ? draft.safetyNotes.join(" ")
                    : t.safetyText}
                </p>
              )}
            </div>
            {edit && (
              <label className="notes-field">
                <span>{t.note}</span>
                <Textarea
                  value={draft.notes}
                  onChange={(event) =>
                    onChange({ ...draft, notes: event.target.value })
                  }
                />
              </label>
            )}
          </CardContent>
        </Card>
      </div>
      <p className="estimate-disclaimer">
        {t.assumptions} {draft.costAssumptions} {draft.co2Assumptions}
      </p>
      <div className="section-actions">
        <Button onClick={onSave}>
          <Save />
          {t.saveProject}
        </Button>
        <Button variant="outline" onClick={onExport}>
          <Download />
          {t.exportPdf}
        </Button>
      </div>
    </section>
  );
}

function SortableBlueprintRow({
  id,
  label,
  disabled,
  children,
}: {
  id: string;
  label: string;
  disabled: boolean;
  children: React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={isDragging ? "sortable-row dragging" : "sortable-row"}
    >
      {!disabled && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="drag-handle"
          aria-label={`${label}: drag to reorder`}
          {...attributes}
          {...listeners}
        >
          <GripVertical />
        </Button>
      )}
      {children}
    </div>
  );
}

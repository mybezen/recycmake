"use client";

import * as React from "react";
import Image from "next/image";
import { Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CommunityPost, Language } from "@/lib/content";
import { copy } from "@/lib/content";

function communityApiError(language: Language, code: string, message: string) {
  return language === "id" && code === "COMMUNITY_NOT_CONFIGURED"
    ? "Penyimpanan komunitas belum disiapkan. Tambahkan DATABASE_URL dan BLOB_READ_WRITE_TOKEN, lalu jalankan migrasi database."
    : language === "id" && code === "COMMUNITY_UNAVAILABLE"
      ? "Penyimpanan komunitas sedang tidak tersedia. Periksa koneksi Neon dan migrasi database."
      : message;
}

export function CommunityHub({ language }: { language: Language }) {
  const t = copy[language];
  const categories = [
    "Semua",
    "Dekorasi",
    "Penyimpanan",
    "Aksesori",
    "Furnitur ringan",
    "Alat bantu",
  ];
  const difficulties = ["Semua", "Mudah", "Sedang", "Sulit"];
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState("Semua");
  const [level, setLevel] = React.useState("Semua");
  const [posts, setPosts] = React.useState<CommunityPost[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [refresh, setRefresh] = React.useState(0);
  React.useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (category !== "Semua") params.set("category", category);
      if (level !== "Semua") params.set("difficulty", level);
      try {
        const response = await fetch(`/api/v1/community/posts?${params}`, {
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok)
          throw new Error(
            communityApiError(
              language,
              result.error?.code,
              result.error?.message ?? "Could not load community posts.",
            ),
          );
        setPosts(result.data);
      } catch (cause) {
        if (!controller.signal.aborted)
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load community posts.",
          );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [category, language, level, query, refresh]);

  const removePost = async (id: string) => {
    if (
      !window.confirm(
        language === "id" ? "Hapus postingan ini?" : "Delete this post?",
      )
    )
      return;
    try {
      const response = await fetch(`/api/v1/community/posts/${id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          communityApiError(
            language,
            result.error?.code,
            result.error?.message ?? "Could not delete this post.",
          ),
        );
      setPosts((current) => current.filter((post) => post.id !== id));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not delete this post.",
      );
    }
  };

  const categoryLabel = (item: string) =>
    language === "id"
      ? item
      : ({
          Semua: t.all,
          Dekorasi: "Decor",
          Penyimpanan: "Storage",
          Aksesori: "Accessories",
          "Furnitur ringan": "Light furniture",
          "Alat bantu": "Useful tools",
        }[item] ?? item);
  const difficultyLabel = (item: string) =>
    item === "Semua"
      ? t.all
      : language === "en"
        ? ({ Mudah: "Easy", Sedang: "Medium", Sulit: "Hard" }[item] ?? item)
        : item;

  return (
    <section className="section-page">
      <div className="section-heading">
        <div>
          <p className="eyebrow">RE:MAKE AI / COMMUNITY</p>
          <h1>{t.communityTitle}</h1>
          <p className="muted-text">
            {language === "id"
              ? "Inspirasi dari barang yang diberi fungsi baru."
              : "Ideas for giving old materials a new purpose."}
          </p>
        </div>
      </div>
      <div className="community-filters">
        <div className="search-field">
          <Search />
          <Input
            aria-label={t.search}
            placeholder={t.search}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <Select
          items={categories.map((item) => ({
            value: item,
            label: categoryLabel(item),
          }))}
          value={category}
          onValueChange={(value) => value && setCategory(value)}
        >
          <SelectTrigger aria-label={t.category}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {categories.map((item) => (
              <SelectItem key={item} value={item}>
                {categoryLabel(item)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          items={difficulties.map((item) => ({
            value: item,
            label: difficultyLabel(item),
          }))}
          value={level}
          onValueChange={(value) => value && setLevel(value)}
        >
          <SelectTrigger aria-label={t.difficultyFilter}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {difficulties.map((item) => (
              <SelectItem key={item} value={item}>
                {difficultyLabel(item)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {error && (
        <Card className="community-error">
          <CardContent>
            <p role="alert">{error}</p>
            <Button
              variant="outline"
              onClick={() => setRefresh((value) => value + 1)}
            >
              {language === "id" ? "Coba lagi" : "Try again"}
            </Button>
          </CardContent>
        </Card>
      )}
      {loading && (
        <p className="muted-text" role="status">
          {language === "id" ? "Memuat karya…" : "Loading projects…"}
        </p>
      )}
      <div className="community-grid" aria-busy={loading}>
        {posts.map((post) => (
          <Card key={post.id} className="community-card">
            <div className="community-art">
              <Image
                src={post.imageUrl}
                alt={`${post.title} by ${post.author}`}
                fill
                unoptimized
                sizes="(max-width: 700px) 100vw, 33vw"
              />
            </div>
            <CardContent>
              <div className="community-card-top">
                <Badge variant="secondary">
                  {categoryLabel(post.category)}
                </Badge>
                {post.owner && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t.delete}
                    onClick={() => void removePost(post.id)}
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
              <h2>{post.title}</h2>
              <p>{post.caption}</p>
              <div className="community-meta">
                <span>{post.author}</span>
                <Badge variant="outline">
                  {difficultyLabel(post.difficulty)}
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
        {!loading && !error && !posts.length && (
          <Card className="empty-state">
            <CardContent>
              <p>{t.noPosts}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </section>
  );
}

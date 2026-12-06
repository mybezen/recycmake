import { z } from "zod";

export const communityPostSchema = z.object({
  title: z.string().trim().min(2).max(100),
  caption: z.string().trim().min(8).max(500),
  displayName: z.string().trim().min(2).max(40),
  category: z.enum([
    "Dekorasi",
    "Penyimpanan",
    "Aksesori",
    "Furnitur ringan",
    "Alat bantu",
  ]),
  difficulty: z.enum(["Mudah", "Sedang", "Sulit"]),
});

export const communityImageTypes = ["image/jpeg", "image/png", "image/webp"];
export const communityImageMaxBytes = 5 * 1024 * 1024;

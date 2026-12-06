"use client";

import { CommunityHub } from "@/components/features/community-hub";
import { useReMake } from "@/components/providers/re-make-provider";

export default function CommunityPage() {
  const { language } = useReMake();
  return <CommunityHub language={language} />;
}

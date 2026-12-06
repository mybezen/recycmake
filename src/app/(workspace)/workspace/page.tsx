"use client";

import { WorkspaceFlow } from "@/components/features/workspace-flow";
import { useReMake } from "@/components/providers/re-make-provider";

export default function WorkspacePage() {
  const { language, photos, setPhotos, chooseIdea, notify } = useReMake();
  return (
    <WorkspaceFlow
      language={language}
      photos={photos}
      onPhotosChange={setPhotos}
      onChooseIdea={chooseIdea}
      notify={notify}
    />
  );
}

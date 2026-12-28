"use client";
import { useCallback } from "react";
import { useFeature, useSiteUi } from "@/components/ui/SiteUi";
import { appPic, mediaPic } from "@/lib/tile-pics";
/** The picture behind a tile of the HOV APP, by the key of the tool (lib/app-catalog). Switch: `tilePics`. */
export function useAppPic() {
  const ui = useSiteUi(), on = useFeature("tilePics"), media = ui.media;
  return useCallback((key: string) => (on ? mediaPic(media, appPic(key)) : undefined), [on, media]);
}

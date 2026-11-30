import { captureRef } from "react-native-view-shot";
import type { ComponentRef } from "react";
import type { View } from "react-native";

export async function capturePhotoWeb(target: ComponentRef<typeof View> | null): Promise<string> {
  if (!target) throw new Error("Ekran görüntüsü alınacak yarış sahnesi bulunamadı.");

  const dataUri = await captureRef(target, { format: "png", result: "data-uri" });
  const download = document.createElement("a");
  download.href = dataUri;
  download.download = `tulpar-yaris-${new Date().toISOString().replace(/[:.]/g, "-")}.png`;
  download.click();
  return "Fotoğraf PNG olarak indirildi.";
}

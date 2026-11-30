import * as MediaLibrary from "expo-media-library";
import { captureRef } from "react-native-view-shot";
import type { ComponentRef } from "react";
import type { View } from "react-native";

export async function capturePhotoNative(target: ComponentRef<typeof View> | null): Promise<string> {
  if (!target) throw new Error("Ekran görüntüsü alınacak yarış sahnesi bulunamadı.");

  const permission = await MediaLibrary.requestPermissionsAsync(true);
  if (!permission.granted) {
    throw new Error("Fotoğrafı galeriye kaydetmek için fotoğraf izni vermen gerekiyor.");
  }

  const uri = await captureRef(target, {
    format: "png",
    quality: 0.95,
    result: "tmpfile",
    handleGLSurfaceViewOnAndroid: true,
  });
  await MediaLibrary.saveToLibraryAsync(uri);
  return "Fotoğraf cihazının galerisine kaydedildi.";
}

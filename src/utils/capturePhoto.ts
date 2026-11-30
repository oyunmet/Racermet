import { Platform, type View } from "react-native";
import type { ComponentRef } from "react";

export type CaptureView = ComponentRef<typeof View>;

export async function capturePhoto(target: CaptureView | null): Promise<string> {
  if (Platform.OS === "web") {
    const { capturePhotoWeb } = await import("./capturePhoto.web");
    return capturePhotoWeb(target);
  }
  const { capturePhotoNative } = await import("./capturePhoto.native");
  return capturePhotoNative(target);
}

import type { PhotoFilter, PhotoCameraPose } from "../game/driveSceneTypes";

export type PhotoModePanelProps = {
  visible: boolean;
  camera: PhotoCameraPose;
  filter: PhotoFilter;
  captureReady: boolean;
  statusMessage: string | null;
  onAdjustCamera: (key: keyof PhotoCameraPose, amount: number) => void;
  onCycleFilter: () => void;
  onClose: () => void;
  onCapture: () => Promise<string>;
};

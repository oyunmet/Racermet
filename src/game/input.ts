/**
 * TULPAR — AŞAMA 1: Denetim ve kontroller
 *
 * Bu modül sürüş girişlerini yönetir:
 * - Direksiyon (steer): -1 (sola) ile +1 (sağa) arasında sürekli değer
 * - Gaz (throttle): ileri hareket
 * - Fren (brake): yavaşlatma / durgunlukta geri vitese geçiş
 * - El freni (handbrake): drift / kilitlenme
 * - Nitro: hız artışı
 *
 * Her kaynak (dokunmatik, klavye, jiroskop, erişilebilirlik) kendi
 * kimliğinde izlenir, böylece çoklu dokunuşla direksiyon ve pedallar aynı
 * anda çalışabilir.
 */

export type DriveInputFrame = {
  /** -1 .. +1, 0 = düz */
  steer: number;
  /** Gaz pedalına basılı mı (ileri) */
  throttle: boolean;
  /** Fren pedalına basılı mı (yavaşlatma, geri vites yapmıyor) */
  brake: boolean;
  /** El frenine basılı mı */
  handbrake: boolean;
  /** Nitro aktif mi */
  nitro: boolean;
  /** Geri vites: yalnızca durgunlukta ve ayrı tuşla seçilir */
  reverse: boolean;
};

export type DriveInputButton = Exclude<keyof DriveInputFrame, "steer">;

export type DriveInputPatch = Partial<DriveInputFrame>;

export type DriveInputState = {
  sources: Map<string, DriveInputPatch>;
};

/**
 * Maksimum direksiyon açısı: ±450° (±2.5π rad).
 * Bırakıldığında simid yumuşakça merkeze döner.
 */
export const STEERING_WHEEL_ROTATION_LIMIT = Math.PI * 2.5;

export function createDriveInputState(): DriveInputState {
  return { sources: new Map() };
}

/**
 * Direksiyon simidini parmakla döndürür. Açı deltasını -π..+π aralığında
 * sarmalar ve ±450° sınırına klamar.
 */
export function accumulateSteeringWheelRotation(
  currentRotation: number,
  previousPointerAngle: number,
  nextPointerAngle: number,
): number {
  let delta = nextPointerAngle - previousPointerAngle;
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return Math.max(
    -STEERING_WHEEL_ROTATION_LIMIT,
    Math.min(STEERING_WHEEL_ROTATION_LIMIT, currentRotation + delta),
  );
}

/**
 * Bir giriş kaynağını ekler/günceller/çıkarır (input === null → çıkar).
 * Güncellenmiş birleşik çerçeveyi döndürür.
 */
export function setDriveInputSource(
  state: DriveInputState,
  source: string,
  input: DriveInputPatch | null,
): DriveInputFrame {
  if (input === null) {
    state.sources.delete(source);
  } else {
    state.sources.set(source, input);
  }
  return readDriveInput(state);
}

/**
 * Tüm kaynakları temizler ve sıfır çerçeve döndürür.
 */
export function resetDriveInput(state: DriveInputState): DriveInputFrame {
  state.sources.clear();
  return readDriveInput(state);
}

/**
 * Aktif tüm kaynakları birleştirip tek DriveInputFrame üretir.
 * steer değerleri toplanıp [-1, 1]'e kırpılır;
 * düğme kaynakları mantıksal VEYA ile birleştirilir.
 */
export function readDriveInput(state: DriveInputState): DriveInputFrame {
  let steer = 0;
  let throttle = false;
  let brake = false;
  let handbrake = false;
  let nitro = false;
  let reverse = false;

  for (const input of state.sources.values()) {
    steer += input.steer ?? 0;
    throttle ||= input.throttle ?? false;
    brake ||= input.brake ?? false;
    handbrake ||= input.handbrake ?? false;
    nitro ||= input.nitro ?? false;
    reverse ||= input.reverse ?? false;
  }

  return {
    steer: Math.max(-1, Math.min(1, steer)),
    throttle,
    brake,
    handbrake,
    nitro,
    reverse,
  };
}

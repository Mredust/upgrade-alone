import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { Gender } from "@/lib/utils/nutrition";

// 身体数据面板只持久化身高、体重与性别，其余指标实时推导
interface BodyProfileState {
  height: string;
  weight: string;
  gender: Gender;
  initialized: boolean;
  setHeight: (height: string) => void;
  setWeight: (weight: string) => void;
  setGender: (gender: Gender) => void;
  initFromMeasure: (height?: number, weight?: number) => void;
}

export const useBodyProfileStore = create<BodyProfileState>()(
  persist(
    (set) => ({
      height: "166",
      weight: "",
      gender: "male",
      initialized: false,
      setHeight: (height) => set({ height }),
      setWeight: (weight) => set({ weight }),
      setGender: (gender) => set({ gender }),
      initFromMeasure: (height, weight) =>
        set({
          height: height !== undefined ? String(height) : "166",
          weight: weight !== undefined ? String(weight) : "",
          initialized: true,
        }),
    }),
    { name: "upgrade-alone-body-profile", version: 1 }
  )
);

export type Gender = "male" | "female";
export type NutritionMode = "cut" | "bulk";

export interface NutritionInput {
  heightCm: number;
  weightKg: number;
  gender: Gender;
  age: number;
  activityFactor: number;
}

export interface MacroTarget {
  target: number;
  min: number;
  max: number;
}

export interface NutritionPlan {
  mode: NutritionMode;
  calories: number;
  protein: MacroTarget;
  fat: MacroTarget;
  carbs: MacroTarget;
  fiber: MacroTarget;
  energyPercent: { protein: number; fat: number; carbs: number };
}

export interface NutritionResult {
  bmr: number;
  tdee: number;
  cut: NutritionPlan;
  bulk: NutritionPlan;
}

// 基础代谢（Mifflin-St Jeor）
export function calcBmr(
  gender: Gender,
  weightKg: number,
  heightCm: number,
  age: number
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return base + (gender === "male" ? 5 : -161);
}

// 减脂与增肌共用一套管线：先定蛋白与脂肪，碳水用剩余热量反推
function buildPlan(mode: NutritionMode, calories: number, weightKg: number): NutritionPlan {
  const isCut = mode === "cut";

  const proteinMin = weightKg * 1.6;
  const proteinMax = weightKg * (isCut ? 2.2 : 2.0);
  const proteinTarget = weightKg * (isCut ? 1.9 : 1.8); // 取区间中值

  const fatTarget = (calories * 0.25) / 9;
  const fatMin = (calories * 0.2) / 9;
  const fatMax = (calories * 0.3) / 9;

  const carbsTarget = Math.max(0, (calories - proteinTarget * 4 - fatTarget * 9) / 4);

  // 纤维为固定目标，不参与热量反推
  const fiber = isCut
    ? { min: 25, max: 30, target: 28 }
    : { min: 25, max: 35, target: 30 };

  const proteinCal = proteinTarget * 4;
  const fatCal = fatTarget * 9;
  const carbsCal = carbsTarget * 4;
  const totalCal = proteinCal + fatCal + carbsCal || 1;

  return {
    mode,
    calories,
    protein: {
      target: Math.round(proteinTarget),
      min: Math.round(proteinMin),
      max: Math.round(proteinMax),
    },
    fat: {
      target: Math.round(fatTarget),
      min: Math.round(fatMin),
      max: Math.round(fatMax),
    },
    carbs: {
      target: Math.round(carbsTarget),
      min: Math.round(carbsTarget),
      max: Math.round(carbsTarget),
    },
    fiber,
    energyPercent: {
      protein: (proteinCal / totalCal) * 100,
      fat: (fatCal / totalCal) * 100,
      carbs: (carbsCal / totalCal) * 100,
    },
  };
}

export function calcNutritionPlans(input: NutritionInput): NutritionResult | null {
  const { heightCm, weightKg, gender, age, activityFactor } = input;
  if (!(heightCm > 0) || !(weightKg > 0) || !(age > 0) || !(activityFactor > 0)) {
    return null;
  }

  const bmr = calcBmr(gender, weightKg, heightCm, age);
  const tdee = bmr * activityFactor;

  // 减脂：TDEE - 400，且不低于 TDEE×0.8 与基础代谢
  const cutCalories = Math.round(Math.max(tdee - 400, tdee * 0.8, bmr) / 10) * 10;
  // 增肌：TDEE + 250（区间 200~300）
  const bulkCalories = Math.round((tdee + 250) / 10) * 10;

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    cut: buildPlan("cut", cutCalories, weightKg),
    bulk: buildPlan("bulk", bulkCalories, weightKg),
  };
}

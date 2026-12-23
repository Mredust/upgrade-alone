"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";

import { NutritionCard } from "@/components/profile/nutrition-card";
import { TrendChart } from "@/components/profile/trend-chart";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useBodyProfileStore } from "@/lib/store/use-body-profile-store";
import { useBodyStore } from "@/lib/store/use-body-store";
import { calcBmi, bmiCategory } from "@/lib/utils/bmi";
import { cn } from "@/lib/utils/cn";
import { calcNutritionPlans } from "@/lib/utils/nutrition";
import type { Gender } from "@/lib/utils/nutrition";

const ACTIVITY_OPTIONS = [
  { value: 1.2, label: "久坐（1.2）" },
  { value: 1.375, label: "轻度活动（1.375）" },
  { value: 1.55, label: "中度活动（1.55）" },
  { value: 1.725, label: "高度活动（1.725）" },
  { value: 1.9, label: "极高活动（1.9）" },
];

const DEFAULT_AGE = 25;
const DEFAULT_ACTIVITY = 1.375;

export function BodyOverview() {
  const measures = useBodyStore((s) => s.measures);
  const heightStr = useBodyProfileStore((s) => s.height);
  const weightStr = useBodyProfileStore((s) => s.weight);
  const gender = useBodyProfileStore((s) => s.gender);
  const initialized = useBodyProfileStore((s) => s.initialized);
  const setHeight = useBodyProfileStore((s) => s.setHeight);
  const setWeight = useBodyProfileStore((s) => s.setWeight);
  const setGender = useBodyProfileStore((s) => s.setGender);
  const initFromMeasure = useBodyProfileStore((s) => s.initFromMeasure);

  const [age, setAge] = useState(String(DEFAULT_AGE));
  const [ageEdited, setAgeEdited] = useState(false);
  const [ageOpen, setAgeOpen] = useState(false);
  const [activityFactor, setActivityFactor] = useState(DEFAULT_ACTIVITY);

  // 首次进入面板时，从最近一条身体记录带入身高、体重
  useEffect(() => {
    if (initialized) return;
    const sorted = [...measures].sort((a, b) => b.date.localeCompare(a.date));
    const latestHeight = sorted.find((m) => m.height !== undefined)?.height;
    const latestWeight = sorted.find((m) => m.weight !== undefined)?.weight;
    initFromMeasure(latestHeight, latestWeight);
  }, [initialized, measures, initFromMeasure]);

  const heightCm = Number(heightStr);
  const weightKg = Number(weightStr);
  const bmi = calcBmi(heightCm, weightKg);
  const category = bmi !== undefined ? bmiCategory(bmi) : null;
  const ageNum = Number(age) > 0 ? Number(age) : DEFAULT_AGE;

  const plans = useMemo(
    () =>
      calcNutritionPlans({
        heightCm,
        weightKg,
        gender,
        age: ageNum,
        activityFactor,
      }),
    [heightCm, weightKg, gender, ageNum, activityFactor]
  );

  return (
    <div className="space-y-3">
      <Card className="p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="text-sm font-semibold">身体数据面板</p>
          <button
            type="button"
            onClick={() => setAgeOpen((o) => !o)}
            className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            年龄：{ageNum} 岁{!ageEdited && "（默认）"}
            <ChevronDown
              className={cn("h-3.5 w-3.5 transition-transform", ageOpen && "rotate-180")}
            />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div>
            <p className="mb-1 text-xs text-muted-foreground">身高（cm）</p>
            <Input
              type="number"
              inputMode="decimal"
              value={heightStr}
              onChange={(e) => setHeight(e.target.value)}
              placeholder="166"
            />
          </div>
          <div>
            <p className="mb-1 text-xs text-muted-foreground">体重（kg）</p>
            <Input
              type="number"
              inputMode="decimal"
              value={weightStr}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="65"
            />
          </div>
          <div>
            <p className="mb-1 text-xs text-muted-foreground">BMI（自动）</p>
            <div className="flex h-9 items-center gap-1.5 rounded-lg border border-border bg-muted px-3 text-sm">
              <span className="font-semibold tabular">
                {bmi !== undefined ? bmi.toFixed(1) : "—"}
              </span>
              {category && (
                <span className={cn("text-xs", category.className)}>{category.label}</span>
              )}
            </div>
          </div>
          <div>
            <p className="mb-1 text-xs text-muted-foreground">性别</p>
            <Select
              value={gender}
              onChange={(e) => setGender(e.target.value as Gender)}
            >
              <option value="male">男</option>
              <option value="female">女</option>
            </Select>
          </div>
          <div>
            <p className="mb-1 text-xs text-muted-foreground">活动系数</p>
            <Select
              value={activityFactor}
              onChange={(e) => setActivityFactor(Number(e.target.value))}
            >
              {ACTIVITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {ageOpen && (
          <div className="mt-3 max-w-[160px]">
            <p className="mb-1 text-xs text-muted-foreground">年龄（默认 25 岁，可编辑）</p>
            <Input
              type="number"
              min={1}
              value={age}
              onChange={(e) => {
                setAge(e.target.value);
                setAgeEdited(true);
              }}
            />
          </div>
        )}

        {plans && (
          <p className="mt-3 text-xs text-muted-foreground">
            基础代谢 <span className="font-medium tabular text-foreground">{plans.bmr}</span> 千卡 ·
            每日总消耗 <span className="font-medium tabular text-foreground">{plans.tdee}</span>{" "}
            千卡（Mifflin-St Jeor）
          </p>
        )}
      </Card>

      {/* PC：左边 BMI(1/4)+趋势图(3/4)，右边 减脂(1/2)+增肌(1/2) */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Card className="p-3 sm:col-span-1">
            <p className="text-xs text-muted-foreground">BMI</p>
            <p className="mt-1 text-2xl font-semibold tabular">
              {bmi !== undefined ? bmi.toFixed(1) : "—"}
            </p>
            {category && (
              <span className={cn("mt-1 inline-block text-xs", category.className)}>
                {category.label}
              </span>
            )}
            <p className="mt-2 text-[10px] leading-tight text-muted-foreground">
              {heightStr || "—"}cm · {weightStr || "—"}kg
            </p>
          </Card>
          <Card className="p-4 sm:col-span-3">
            <p className="mb-3 text-sm font-semibold">BMI / 体重趋势</p>
            <TrendChart />
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <NutritionCard title="减脂数据" subtitle="热量缺口" plan={plans?.cut ?? null} />
          <NutritionCard title="增肌数据" subtitle="热量盈余" plan={plans?.bulk ?? null} />
        </div>
      </div>
    </div>
  );
}

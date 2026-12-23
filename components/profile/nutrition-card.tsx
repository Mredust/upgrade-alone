"use client";

import { Card } from "@/components/ui/card";
import type { NutritionPlan } from "@/lib/utils/nutrition";

interface NutritionCardProps {
  title: string;
  subtitle: string;
  plan: NutritionPlan | null;
}

const COLORS = {
  carbs: "#3B82F6",
  fat: "#F59E0B",
  protein: "#22C55E",
  fiber: "#A855F7",
};

export function NutritionCard({ title, subtitle, plan }: NutritionCardProps) {
  if (!plan) {
    return (
      <Card className="flex flex-col p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold">{title}</p>
          <span className="text-[10px] text-muted-foreground">{subtitle}</span>
        </div>
        <div className="flex h-40 items-center justify-center text-xs text-muted-foreground">
          请输入有效的身高和体重
        </div>
      </Card>
    );
  }

  const { carbs, fat, protein } = plan.energyPercent;
  const gradient = `conic-gradient(${COLORS.carbs} 0% ${carbs}%, ${COLORS.fat} ${carbs}% ${
    carbs + fat
  }%, ${COLORS.protein} ${carbs + fat}% 100%)`;

  const rows = [
    { key: "carbs", label: "碳水", color: COLORS.carbs, data: plan.carbs, showRange: false },
    { key: "fat", label: "脂肪", color: COLORS.fat, data: plan.fat, showRange: true },
    { key: "protein", label: "蛋白", color: COLORS.protein, data: plan.protein, showRange: true },
    { key: "fiber", label: "纤维", color: COLORS.fiber, data: plan.fiber, showRange: true },
  ];
  const maxGrams = Math.max(
    plan.carbs.target,
    plan.fat.target,
    plan.protein.target,
    plan.fiber.target,
    1
  );

  return (
    <Card className="flex flex-col p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">{title}</p>
        <span className="text-[10px] text-muted-foreground">{subtitle}</span>
      </div>

      <div className="mt-2 flex items-center gap-3">
        <div
          className="relative h-20 w-20 shrink-0 rounded-full"
          style={{ background: gradient }}
          title="宏量供能占比"
        >
          <div className="absolute inset-[13px] flex flex-col items-center justify-center rounded-full bg-card">
            <span className="text-[9px] leading-none text-muted-foreground">碳水</span>
            <span className="mt-0.5 text-xs font-semibold tabular">
              {Math.round(carbs)}%
            </span>
          </div>
        </div>
        <div className="min-w-0">
          <p className="text-[10px] text-muted-foreground">目标热量</p>
          <p className="text-xl font-semibold leading-tight tabular">
            {plan.calories}
            <span className="ml-1 text-xs font-normal text-muted-foreground">千卡</span>
          </p>
          <p className="mt-1 text-[10px] leading-tight text-muted-foreground">
            蛋白 {Math.round(protein)}% · 脂肪 {Math.round(fat)}%
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {rows.map((row) => (
          <div key={row.key}>
            <div className="flex items-center justify-between gap-1 text-[11px]">
              <span className="flex items-center gap-1 text-muted-foreground">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: row.color }}
                />
                {row.label}
              </span>
              <span className="tabular">
                <span className="font-medium">{row.data.target}</span>
                <span className="text-muted-foreground"> g</span>
                {row.showRange && (
                  <span className="ml-1 text-[10px] text-muted-foreground">
                    ({row.data.min}–{row.data.max})
                  </span>
                )}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.max(4, (row.data.target / maxGrams) * 100)}%`,
                  backgroundColor: row.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

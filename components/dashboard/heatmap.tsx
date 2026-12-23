"use client";

import { useMemo } from "react";
import {
  addDays,
  endOfMonth,
  format,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";

import { cn } from "@/lib/utils/cn";

export type HeatmapMode = "year" | "mobile";

interface HeatmapProps {
  title: string;
  checkedDates: Set<string>;
  mode: HeatmapMode;
}

const WEEKDAY_LABELS = ["一", "二", "三", "四", "五", "六", "日"];

interface MonthBlock {
  key: string;
  label: string;
  weeks: (string | null)[][];
}

function buildMonthBlocks(mode: HeatmapMode): MonthBlock[] {
  const today = new Date();
  const firstDays: Date[] = [];

  if (mode === "year") {
    // PC：近半年（含本月，共 6 个月）
    const thisMonth = startOfMonth(today);
    for (let i = 5; i >= 0; i--) firstDays.push(subMonths(thisMonth, i));
  } else {
    // 移动端：仅显示本月
    firstDays.push(startOfMonth(today));
  }

  return firstDays.map((firstDay) => {
    const lastDay = endOfMonth(firstDay);
    const start = startOfWeek(firstDay, { weekStartsOn: 1 });

    const totalDays = Math.floor((lastDay.getTime() - start.getTime()) / 86400000) + 1;
    const weekCount = Math.ceil(totalDays / 7);

    const weeks: (string | null)[][] = [];
    for (let w = 0; w < weekCount; w++) {
      const col: (string | null)[] = [];
      for (let d = 0; d < 7; d++) {
        const day = addDays(start, w * 7 + d);
        const t = day.getTime();
        col.push(
          t >= firstDay.getTime() && t <= lastDay.getTime() ? format(day, "yyyy-MM-dd") : null
        );
      }
      weeks.push(col);
    }

    return { key: format(firstDay, "yyyy-MM"), label: format(firstDay, "M月"), weeks };
  });
}

export function Heatmap({ title, checkedDates, mode }: HeatmapProps) {
  const months = useMemo(() => buildMonthBlocks(mode), [mode]);
  const compact = mode === "year";
  const cellSize = compact ? "h-3 w-3" : "h-3.5 w-3.5";
  const cellGap = compact ? "gap-0.5" : "gap-1";

  return (
    <div className="rounded border border-border p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="text-xs text-muted-foreground">
          {mode === "year" ? "近半年" : "本月"}
        </span>
      </div>
      <div className={cn("flex gap-1 overflow-x-auto", mode === "mobile" && "justify-center")}>
        <div className="flex shrink-0 flex-col">
          <span className="mb-1 text-[10px] leading-none">&nbsp;</span>
          <div className={cn("flex flex-col", cellGap)}>
            {WEEKDAY_LABELS.map((l, i) => (
              <span
                key={i}
                className={cn(
                  "flex items-center text-[10px] leading-none text-muted-foreground",
                  compact ? "h-3" : "h-3.5"
                )}
              >
                {l}
              </span>
            ))}
          </div>
        </div>
        <div className="flex gap-1">
          {months.map((month) => (
            <div key={month.key} className="flex flex-col items-center">
              <span className="mb-1 text-[10px] leading-none text-muted-foreground">
                {month.label}
              </span>
              <div className={cn("flex", cellGap)}>
                {month.weeks.map((week, wi) => (
                  <div key={wi} className={cn("flex flex-col", cellGap)}>
                    {week.map((date, di) => {
                      if (date === null) {
                        return (
                          <div key={`blank-${wi}-${di}`} className={cn(cellSize, "rounded-sm")} />
                        );
                      }
                      const checked = checkedDates.has(date);
                      return (
                        <div
                          key={date}
                          title={`${date}${checked ? "：已打卡" : ""}`}
                          className={cn(
                            cellSize,
                            "rounded-sm",
                            checked ? "bg-success" : "bg-muted"
                          )}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
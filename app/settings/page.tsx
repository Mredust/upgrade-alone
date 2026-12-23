"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Download, Dumbbell, FileSpreadsheet, Sparkles, Trash2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { DateField } from "@/components/ui/date-field";
import { Dialog } from "@/components/ui/dialog";
import { useBodyStore } from "@/lib/store/use-body-store";
import { useDietStore } from "@/lib/store/use-diet-store";
import { useHabitStore } from "@/lib/store/use-habit-store";
import { useSkinStore } from "@/lib/store/use-skin-store";
import { useSleepStore } from "@/lib/store/use-sleep-store";
import { useTrainingStore } from "@/lib/store/use-training-store";
import { toast } from "@/lib/store/use-toast-store";
import { todayKey } from "@/lib/utils/date";
import { exportAsXlsx } from "@/lib/utils/export";
import type { ExportCategory } from "@/lib/utils/export";
import { downloadJsonTemplate, importData } from "@/lib/utils/import";

const CATEGORY_OPTIONS: { key: ExportCategory; label: string }[] = [
  { key: "skin", label: "护肤" },
  { key: "training", label: "健身" },
  { key: "diet", label: "饮食" },
  { key: "sleep", label: "睡眠" },
  { key: "records", label: "记录" },
  { key: "body", label: "我的" },
  { key: "skinProducts", label: "护肤品" },
  { key: "trainingActions", label: "动作" },
];

type ClearCategory = "skin" | "training" | "diet" | "sleep" | "records" | "body";

const CLEAR_OPTIONS: { key: ClearCategory; label: string }[] = [
  { key: "skin", label: "护肤" },
  { key: "training", label: "健身" },
  { key: "diet", label: "饮食" },
  { key: "sleep", label: "睡眠" },
  { key: "records", label: "记录" },
  { key: "body", label: "我的" },
];

export default function SettingsPage() {
  const [clearOpen, setClearOpen] = useState(false);
  const [clearCategories, setClearCategories] = useState<ClearCategory[]>([]);
  const [exportOpen, setExportOpen] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState(todayKey());
  const [categories, setCategories] = useState<ExportCategory[]>([
    "skin",
    "training",
    "diet",
    "sleep",
    "records",
    "body",
    "skinProducts",
    "trainingActions",
  ]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleCategory = (key: ExportCategory, checked: boolean) =>
    setCategories((c) => (checked ? (c.includes(key) ? c : [...c, key]) : c.filter((x) => x !== key)));

  const handleExport = () => {
    if (categories.length === 0) {
      toast("请至少选择一个导出栏目", "warning");
      return;
    }
    exportAsXlsx({
      categories,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    });
    toast("已导出 Excel", "success");
    setExportOpen(false);
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const result = await importData(String(reader.result ?? ""));
        toast(
          `已导入并同步云端：护肤 ${result.skin} 条、健身 ${result.training} 条、饮食 ${result.diet} 条、睡眠 ${result.sleep} 条、记录 ${result.records} 条、我的 ${result.body} 条、护肤品 ${result.skinProducts} 条、动作 ${result.trainingActions} 条`,
          "success"
        );
      } catch {
        toast("导入失败：JSON 格式不正确或云端同步失败", "error");
      }
    };
    reader.readAsText(file);
  };

  const toggleClearCategory = (key: ClearCategory, checked: boolean) =>
    setClearCategories((c) =>
      checked ? (c.includes(key) ? c : [...c, key]) : c.filter((x) => x !== key)
    );

  const handleClear = () => {
    if (clearCategories.length === 0) {
      toast("请至少选择一个要清空的栏目", "warning");
      return;
    }
    const resetters: Record<ClearCategory, () => void> = {
      skin: () => useSkinStore.getState().reset(),
      training: () => useTrainingStore.getState().reset(),
      diet: () => useDietStore.getState().reset(),
      sleep: () => useSleepStore.getState().reset(),
      records: () => useHabitStore.getState().reset(),
      body: () => useBodyStore.getState().reset(),
    };
    for (const key of clearCategories) resetters[key]();
    const labels = CLEAR_OPTIONS.filter((o) => clearCategories.includes(o.key)).map((o) => o.label);
    toast(`已清空：${labels.join("、")}`, "warning");
    setClearCategories([]);
    setClearOpen(false);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">设置</h1>

      <Card className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">数据备份</p>
            <p className="mt-1 hidden text-xs text-muted-foreground lg:block">
              点击导出后选择日期范围与导出栏目，导出为 Excel（每个栏目一个 sheet）。
            </p>
          </div>
          <Button variant="outline" onClick={() => setExportOpen(true)} className="shrink-0">
            <FileSpreadsheet className="h-4 w-4" />
            导出 Excel
          </Button>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">数据导入</p>
            <p className="mt-1 hidden text-xs text-muted-foreground lg:block">
              下载 JSON 模板后按结构填写，导入护肤 / 健身 / 饮食 / 睡眠 / 记录 / 我的数据。
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="outline" onClick={downloadJsonTemplate}>
              <Download className="h-4 w-4" />
              下载模板
            </Button>
            <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-4 w-4" />
              导入 JSON
            </Button>
          </div>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleImportFile(file);
            e.target.value = "";
          }}
        />
      </Card>

      <Card className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">护肤品管理</p>
            <p className="mt-1 hidden text-xs text-muted-foreground lg:block">
              管理洁面、爽肤水、眼霜、精华、乳液、面霜、防晒下使用的产品，供护肤记录表单下拉选择。
            </p>
          </div>
          <Link
            href="/settings/skin-products"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Sparkles className="h-4 w-4" />
            进入管理
          </Link>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">训练动作管理</p>
            <p className="mt-1 hidden text-xs text-muted-foreground lg:block">
              管理各部位下的动作列表，供训练记录表单多选（胸、背、肩、腿、三头、二头、腹、有氧）。
            </p>
          </div>
          <Link
            href="/settings/training-actions"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Dumbbell className="h-4 w-4" />
            进入管理
          </Link>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">危险操作</p>
            <p className="mt-1 hidden text-xs text-muted-foreground lg:block">
              选择指定栏目清空护肤、训练、饮食、身体、睡眠与打卡记录，且无法恢复。
            </p>
          </div>
          <Button
            variant="destructive"
            onClick={() => {
              setClearCategories([]);
              setClearOpen(true);
            }}
            className="shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            清空数据
          </Button>
        </div>
      </Card>

      <Dialog open={exportOpen} onOpenChange={setExportOpen} title="导出数据">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-1 text-sm text-muted-foreground">开始日期</p>
              <DateField value={startDate} onChange={setStartDate} />
            </div>
            <div>
              <p className="mb-1 text-sm text-muted-foreground">结束日期</p>
              <DateField value={endDate} onChange={setEndDate} />
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">导出栏目</p>
            <div className="flex flex-wrap gap-4">
              {CATEGORY_OPTIONS.map((opt) => (
                <Checkbox
                  key={opt.key}
                  label={opt.label}
                  checked={categories.includes(opt.key)}
                  onCheckedChange={(v) => toggleCategory(opt.key, v)}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setExportOpen(false)}>
              取消
            </Button>
            <Button onClick={handleExport}>
              <FileSpreadsheet className="h-4 w-4" />
              导出
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={clearOpen} onOpenChange={setClearOpen} title="清空数据">
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium">选择要清空的栏目</p>
            <div className="flex flex-wrap gap-4">
              {CLEAR_OPTIONS.map((opt) => (
                <Checkbox
                  key={opt.key}
                  label={opt.label}
                  checked={clearCategories.includes(opt.key)}
                  onCheckedChange={(v) => toggleClearCategory(opt.key, v)}
                />
              ))}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            将删除所选栏目的全部记录，且无法恢复。建议先导出 Excel 备份。
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setClearOpen(false)}>
              取消
            </Button>
            <Button variant="destructive" onClick={handleClear}>
              确认清空
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
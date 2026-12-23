"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { BodyOverview } from "@/components/profile/body-overview";
import { MeasureForm } from "@/components/profile/measure-form";
import { MeasureList } from "@/components/profile/measure-list";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { useBodyStore } from "@/lib/store/use-body-store";
import type { BodyMeasure } from "@/lib/types";

export default function ProfilePage() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BodyMeasure | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const add = useBodyStore((s) => s.add);
  const update = useBodyStore((s) => s.update);
  const reset = useBodyStore((s) => s.reset);

  const handleSubmit = (data: Omit<BodyMeasure, "id">) => {
    if (editing) update(editing.id, data);
    else add(data);
    setOpen(false);
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">我的</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setConfirmClear(true)}>
            <Trash2 className="h-4 w-4" />
            清理
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            新增
          </Button>
        </div>
      </div>

      <BodyOverview />

      <MeasureList
        onEdit={(m) => {
          setEditing(m);
          setOpen(true);
        }}
      />

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? "编辑身体数据" : "新增身体数据"}
      >
        <MeasureForm
          initial={editing ?? undefined}
          onSubmit={handleSubmit}
          onCancel={() => setOpen(false)}
        />
      </Dialog>

      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title="确认清空身体数据？"
        description="将删除所有身体记录（身高、体重、围度等），且无法恢复。"
        confirmLabel="确认清理"
        destructive
        onConfirm={reset}
      />
    </div>
  );
}
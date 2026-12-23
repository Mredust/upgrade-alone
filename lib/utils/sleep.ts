import type { SleepRecord } from "@/lib/types";

// 熬夜判定基准线（系统内置）
export const BEDTIME_BASELINE = "23:00";

// "HH:mm" -> 分钟数；非法输入返回 0
export function timeToMinutes(t: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t ?? "");
  if (!m) return 0;
  return Number(m[1]) * 60 + Number(m[2]);
}

// 分钟数 -> "HH:mm"（自动对 24h 取模）
export function minutesToTime(min: number): string {
  const m = ((Math.round(min) % (24 * 60)) + 24 * 60) % (24 * 60);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

// 入睡时间趋势坐标：0-24 小时制（分钟数 0-1440）
export function bedtimeChartValue(t: string): number {
  return timeToMinutes(t);
}

export const BEDTIME_CHART_TICKS = [0, 6 * 60, 12 * 60, 18 * 60, 24 * 60];

// 归一化到“当天晚上”：早于 12:00 视为跨天凌晨，+24h（用于比较入睡先后）
function normalizeMinutes(t: string): number {
  const m = timeToMinutes(t);
  return m < 12 * 60 ? m + 24 * 60 : m;
}

// 日期 + "HH:mm" -> 本地时间；非法输入返回 null
function toDateTime(date: string, t: string): Date | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t ?? "");
  if (!date || !m) return null;
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  return d;
}

// 睡眠时间窗：入睡时间为所选日期，起床时间默认为日期次日；
// 若起床时间晚于入睡时间（如 01:00 入睡、08:00 起床），则按同一天处理。
export function sleepWindow(
  date: string,
  sleepTime: string,
  wakeTime: string
): { start: Date; wake: Date } | null {
  const start = toDateTime(date, sleepTime);
  const wake = toDateTime(date, wakeTime);
  if (!start || !wake) return null;
  if (wake <= start) wake.setDate(wake.getDate() + 1);
  return { start, wake };
}

// 夜间睡眠分钟数（例：2026-11-11 23:00 入睡 → 2026-11-12 07:00 起床 = 480 分钟）
export function calcNightMinutes(date: string, sleepTime: string, wakeTime: string): number {
  const win = sleepWindow(date, sleepTime, wakeTime);
  if (!win) return 0;
  return Math.round((win.wake.getTime() - win.start.getTime()) / 60000);
}

// 总睡眠分钟数（传入完整记录）= 夜间 + 午睡
export function calcTotalMinutes(r: SleepRecord): number {
  return calcNightMinutes(r.date, r.sleepTime, r.wakeTime) + (r.napMinutes || 0);
}

// 总睡眠分钟数（直接传入日期、时间与午睡）
export function calcTotalDuration(
  date: string,
  sleepTime: string,
  wakeTime: string,
  napMinutes: number
): number {
  return calcNightMinutes(date, sleepTime, wakeTime) + (napMinutes || 0);
}

export function formatDuration(min: number): string {
  if (!min || min <= 0) return "0分钟";
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}分钟`;
  if (m === 0) return `${h}小时`;
  return `${h}小时${m}分`;
}

// 是否熬夜：入睡时间超过基准线（入睡在凌晨也视为更晚）
export function isLateNight(sleepTime: string): boolean {
  if (!sleepTime) return false;
  return normalizeMinutes(sleepTime) > normalizeMinutes(BEDTIME_BASELINE);
}

// 线性插值：x 在 [x0, x1] 内从 y0 线性变化到 y1，超出区间按端点值截断
function lerp(x: number, x0: number, x1: number, y0: number, y1: number): number {
  if (x1 === x0) return y0;
  const t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
  return y0 + (y1 - y0) * t;
}

// 1. 睡眠时长得分（0-100）
function scoreDuration(minutes: number): number {
  if (minutes >= 420 && minutes <= 540) return 100; // 7~9 小时
  if (minutes >= 360 && minutes < 420) return lerp(minutes, 360, 420, 70, 100); // 6~7 小时
  if (minutes > 540 && minutes <= 600) return lerp(minutes, 540, 600, 100, 70); // 9~10 小时
  if (minutes >= 300 && minutes < 360) return lerp(minutes, 300, 360, 40, 70); // 5~6 小时
  if (minutes > 600 && minutes <= 660) return lerp(minutes, 600, 660, 70, 40); // 10~11 小时
  if (minutes < 300) return lerp(minutes, 240, 300, 0, 40); // <5 小时，越短越低
  return lerp(minutes, 660, 720, 40, 0); // >11 小时，越长越低
}

// 2. 入睡时间合理性得分（0-100）
function scoreBedtime(sleepTime: string): number {
  if (!sleepTime) return 0;
  const m = normalizeMinutes(sleepTime);
  const T21 = 21 * 60; // 21:00
  const T22 = 22 * 60; // 22:00
  const T2330 = 23 * 60 + 30; // 23:30
  const T0030 = 24 * 60 + 30; // 00:30
  const T02 = 26 * 60; // 02:00
  if (m < T21) return 85; // 21:00 前入睡，轻微扣分
  if (m < T22) return lerp(m, T21, T22, 85, 100); // 21:00~22:00
  if (m <= T2330) return 100; // 22:00~23:30
  if (m <= T0030) return lerp(m, T2330, T0030, 100, 60); // 23:30~00:30
  if (m <= T02) return lerp(m, T0030, T02, 60, 20); // 00:30~02:00
  return lerp(m, T02, T02 + 120, 20, 0); // 02:00 以后，越晚越低
}

// 3. 午睡适度性得分（0-100）
function scoreNap(napMinutes: number): number {
  const m = Math.max(0, napMinutes || 0);
  if (m <= 30) return 100; // 0~30 分钟
  if (m <= 60) return lerp(m, 30, 60, 100, 60); // 30~60 分钟
  if (m <= 90) return lerp(m, 60, 90, 60, 20); // 60~90 分钟
  return lerp(m, 90, 120, 20, 0); // 90 分钟以上，越长越低
}

// 睡眠质量系统评分（0-100）= 时长×0.6 + 入睡时间×0.25 + 午睡×0.15
// 时长按「入睡日期 → 日期次日」计算，例如 11-11 23:00 入睡、11-12 07:00 起床 = 8 小时
export function scoreSleepQuality(
  date: string,
  sleepTime: string,
  wakeTime: string,
  napMinutes: number
): number {
  const durationScore = scoreDuration(calcTotalDuration(date, sleepTime, wakeTime, napMinutes));
  const bedtimeScore = scoreBedtime(sleepTime);
  const napScore = scoreNap(napMinutes);
  return Math.round(durationScore * 0.6 + bedtimeScore * 0.25 + napScore * 0.15);
}

export interface SleepStats {
  avgBedtime: string; // 平均入睡时间 HH:mm
  avgDurationMinutes: number; // 平均总睡眠时长（分钟）
  lateNightDays: number; // 熬夜天数
  regularity: number; // 作息规律度 0-100（入睡时间标准差）
}

export function computeSleepStats(records: SleepRecord[]): SleepStats {
  const withTime = records.filter((r) => r.sleepTime && r.wakeTime);

  let avgBedtime = "—";
  let avgDurationMinutes = 0;
  let stdDevMinutes = 0;

  if (withTime.length > 0) {
    const bedtimes = withTime.map((r) => normalizeMinutes(r.sleepTime));
    const durations = withTime.map((r) => calcTotalMinutes(r));
    const avgB = bedtimes.reduce((a, b) => a + b, 0) / bedtimes.length;
    avgBedtime = minutesToTime(avgB);
    avgDurationMinutes = Math.round(durations.reduce((a, b) => a + b, 0) / durations.length);
    const variance = bedtimes.reduce((a, b) => a + (b - avgB) ** 2, 0) / bedtimes.length;
    stdDevMinutes = Math.sqrt(variance);
  }

  const lateNightDays = records.filter((r) => isLateNight(r.sleepTime)).length;
  // 标准差越大越不规律；每 1 分钟标准差扣 1.5 分，最低 0 分
  const regularity = withTime.length > 0 ? Math.max(0, Math.round(100 - stdDevMinutes * 1.5)) : 0;

  return { avgBedtime, avgDurationMinutes, lateNightDays, regularity };
}

// 睡眠质量评级（0-100 → 优秀/良好/一般/需关注）及对应颜色
export type SleepGrade = "优秀" | "良好" | "一般" | "需关注";

export const SLEEP_GRADE_COLOR: Record<SleepGrade, string> = {
  优秀: "#22C55E",
  良好: "#3B82F6",
  一般: "#F59E0B",
  需关注: "#EF4444",
};

export function sleepGrade(quality: number): SleepGrade {
  if (quality >= 85) return "优秀";
  if (quality >= 70) return "良好";
  if (quality >= 55) return "一般";
  return "需关注";
}
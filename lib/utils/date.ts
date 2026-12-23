import { format, subDays } from "date-fns";

export function todayKey(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function yesterdayKey(): string {
  return format(subDays(new Date(), 1), "yyyy-MM-dd");
}
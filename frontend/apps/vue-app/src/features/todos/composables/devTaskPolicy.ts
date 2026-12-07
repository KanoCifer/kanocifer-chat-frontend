// DevTask 的纯规则 —— 不依赖 Vue / Pinia，可独立单测。
import type { DevTask, DevTaskPriority, DevTaskStatus } from '@readinglist/types';

/** v3 全量状态，顺序即看板从左到右的阅读流。 */
export const V3_STATUSES: readonly DevTaskStatus[] = [
  '待评估',
  '待排期',
  '进行中',
  '已搁置',
  '已完成',
] as const;

/** 优先级列表，按权重升序。UI 选择器按此顺序展示。 */
export const PRIORITIES: readonly DevTaskPriority[] = [
  'P0 紧急',
  'P1 高',
  'P2 中',
  'P3 低',
] as const;

/**
 * 默认状态推进（跳开"已搁置"——搁置与恢复是用户主动选择，不在循环里）。
 * 已搁置 → 待排期，已完成 → 待评估（闭环起点）。
 */
export const STATUS_CYCLE: Record<DevTaskStatus, DevTaskStatus> = {
  待评估: '待排期',
  待排期: '进行中',
  进行中: '已完成',
  已搁置: '待排期',
  已完成: '待评估',
};

/** 给定当前状态，返回循环推进后的下一状态。 */
export function nextStatus(current: DevTaskStatus): DevTaskStatus {
  return STATUS_CYCLE[current];
}

const PRIORITY_WEIGHT: Record<DevTaskPriority, number> = {
  'P0 紧急': 0,
  'P1 高': 1,
  'P2 中': 2,
  'P3 低': 3,
};

const UNKNOWN_PRIORITY_WEIGHT = 9;

/**
 * 优先级权重：P0 最高（0），P3 最低（3）。
 * 未知 / 缺失值降级为 9，确保排到队尾。
 */
export function priorityWeight(p: DevTaskPriority | undefined | null): number {
  if (!p) return UNKNOWN_PRIORITY_WEIGHT;
  return PRIORITY_WEIGHT[p] ?? UNKNOWN_PRIORITY_WEIGHT;
}

/** `YYYY-MM-DD` 形式的今日字符串 —— 比 Date 实例更便宜，且可字典序比较。 */
export function todayString(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** 按状态分组（排除已软删除，按 sort_order 升序）。 */
export function tasksByStatus(
  tasks: DevTask[],
  status: DevTaskStatus,
): DevTask[] {
  return tasks
    .filter((t) => t.status === status && !t.is_deleted)
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
}

/** 在进行中。 */
export function inProgress(tasks: DevTask[]): DevTask[] {
  return tasksByStatus(tasks, '进行中');
}

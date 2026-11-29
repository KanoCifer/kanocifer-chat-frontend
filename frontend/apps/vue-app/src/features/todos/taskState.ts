import type { Component } from 'vue';
import {
  CircleDashed,
  ClipboardList,
  Clock,
  ListChecks,
  TriangleAlert,
} from '@lucide/vue';
import type { DevTask } from './api';

const DAY_MS = 86400000;

export type TaskStateTone = 'danger' | 'warning' | 'accent' | 'muted';

export interface TaskStateMeta {
  /** 语义图标 */
  icon: Component;
  /** 色调档位，决定卡片左侧徽标圆的配色 */
  tone: TaskStateTone;
  /** 状态描述（无障碍文案 / tooltip） */
  label: string;
}

/** 色调 → 语义化 Tailwind class（取值来自 @readinglist/brand 主题变量） */
export const TASK_STATE_TONE_CLASS: Record<TaskStateTone, string> = {
  danger: 'bg-destructive/10 text-destructive',
  warning: 'bg-warning/15 text-warning',
  accent: 'bg-accent/15 text-accent',
  muted: 'bg-surface text-muted',
};

export interface TaskDateContext {
  /** 今日零点（毫秒） */
  todayMs: number;
  /** 到期时间（毫秒）；无有效 due_date 时为 NaN */
  dueMs: number;
  /** 是否存在有效 due_date */
  hasDue: boolean;
  /** 是否已逾期 */
  isOverdue: boolean;
  /** 逾期天数（未逾期时为 0） */
  overdueDays: number;
  /** 距今天数；无有效 due_date 时为 NaN */
  daysToDue: number;
}

/** 一次算完日期派生，供状态路由与到期文案共用，避免重复分配 Date。 */
export function taskDateContext(task: DevTask): TaskDateContext {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayMs = today.getTime();

  const dueMs = task.due_date ? new Date(task.due_date).getTime() : NaN;
  const hasDue = Number.isFinite(dueMs);
  const isOverdue = hasDue && dueMs < todayMs;

  return {
    todayMs,
    dueMs,
    hasDue,
    isOverdue,
    overdueDays: isOverdue ? Math.floor((todayMs - dueMs) / DAY_MS) : 0,
    daysToDue: hasDue ? (dueMs - todayMs) / DAY_MS : NaN,
  };
}

function kindState(kind?: string): TaskStateMeta {
  return kind === 'subtask'
    ? { icon: ListChecks, tone: 'accent', label: '子任务' }
    : { icon: ClipboardList, tone: 'muted', label: '规格' };
}

/**
 * 任务卡左侧徽标的状态路由。
 *
 * 口径与历史实现逐字对齐：
 *   1. 无截止日期      → CircleDashed（无期限）
 *   2. 已逾期          → TriangleAlert（危险）
 *   3. 3 天内到期      → Clock（临近）
 *   4. kind = subtask  → ListChecks（可执行）
 *   5. 其余（spec 等） → ClipboardList（规划）
 */
export function pickTaskState(
  task: DevTask,
  ctx: TaskDateContext = taskDateContext(task),
): TaskStateMeta {
  if (!task.due_date) {
    return { icon: CircleDashed, tone: 'muted', label: '无截止日期' };
  }
  if (!ctx.hasDue) {
    return kindState(task.kind);
  }
  if (ctx.isOverdue) {
    return { icon: TriangleAlert, tone: 'danger', label: '已逾期' };
  }
  if (ctx.daysToDue <= 3) {
    return { icon: Clock, tone: 'warning', label: '临近截止' };
  }
  return kindState(task.kind);
}

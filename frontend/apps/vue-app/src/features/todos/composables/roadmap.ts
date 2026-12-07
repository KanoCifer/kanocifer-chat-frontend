// 排期轴的纯领域逻辑 —— 不依赖 Vue / Pinia，可独立单测。
//
// 取数与画布是两件事：
//   取数范围 = 后端 due_start_date / due_end_date 过滤的 **截止日**（due_date）；
//   画布横轴 = 同一批任务的截止日，条从今天拉到截止日，逾期的从截止日拖回今天。
// 窗口之前就到期、且还没完成的任务要另行补齐，否则它们在窗口视图里会整个消失。
import type {
  DevTask,
  DevTaskStatus,
  ListDevTasksParams,
} from '@readinglist/types';
import { todayString, V3_STATUSES } from './devTaskPolicy';

const DAY_MS = 86400000;

/** 时间轴视窗（决定取数范围）。 */
export type RoadmapRange = 'week' | 'future' | 'all';

export const ROADMAP_RANGES: {
  key: RoadmapRange;
  label: string;
  /** 取数口径说明 —— 视窗过滤的是截止日（后端 due_start_date / due_end_date）。 */
  hint: string;
}[] = [
  { key: 'week', label: '本周', hint: '本周到期的任务' },
  { key: 'future', label: '未来 4 周', hint: '未来 4 周到期的任务' },
  { key: 'all', label: '全部', hint: '全部任务' },
];

/** 逾期补齐用的状态 —— 除"已完成"外都还在路上。后端 status 只接受单值，只能分次取。 */
const OPEN_STATUSES: DevTaskStatus[] = V3_STATUSES.filter(
  (s) => s !== '已完成',
);

export interface RoadmapDomain {
  /** 视窗起点（epoch ms，当日 00:00） */
  start: number;
  /** 视窗终点（epoch ms，当日 00:00） */
  end: number;
  /** 视窗日历天数（含首尾两天） */
  days: number;
}

/** 条的三种形态。 */
export type RoadmapBarTone = 'active' | 'overdue' | 'done';

export interface RoadmapBar {
  /** 左端占视窗百分比 */
  left: number;
  /** 长度占视窗百分比 */
  width: number;
  tone: RoadmapBarTone;
}

export interface RoadmapRow {
  task: DevTask;
  bar: RoadmapBar;
}

export interface RoadmapGroup {
  key: string;
  label: string;
  rows: RoadmapRow[];
}

export interface RoadmapTick {
  left: number;
  label: string;
}

/** 轴的最长跨度：个别远期任务不能把整条轴拉长（两端各留 1 天余量）。 */
export const MAX_SPAN_DAYS = 120;

/** 全部视窗的下界 —— 后端两端都不传时会默认只返回前后两周内创建的任务。 */
const ALL_SCOPE_FLOOR = '2000-01-01';

/** 当日零点的 epoch ms。 */
export function startOfDay(now: Date = new Date()): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** 把 YYYY-MM-DD 解析成当日零点。 */
export function parseDay(date: string): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** 本周一 00:00（自然周起点）。 */
export function startOfNaturalWeek(now: Date = new Date()): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

/**
 * 取数范围 —— 映射到后端的 due_date 过滤。
 *   week   = 本周（周一 ~ 周日）到期
 *   future = 未来 4 周（含今天）到期
 *   all    = 全部（created_at 下界取全量，避开后端的默认两周窗口）
 *
 * 窗口视图还要带上"窗口之前就到期、且还没完成"的任务：
 * 它们按状态分次取（后端 status 只认单值），否则会被窗口过滤整个挡掉。
 */
export function roadmapScope(
  range: RoadmapRange,
  now: Date = new Date(),
): ListDevTasksParams[] {
  const today = startOfDay(now);
  if (range === 'all') {
    return [{ start_date: ALL_SCOPE_FLOOR }];
  }

  const monday = startOfNaturalWeek(now);
  const windowStart = range === 'week' ? monday : today;
  const windowEnd =
    range === 'week' ? monday + 6 * DAY_MS : today + 27 * DAY_MS;

  const scopes: ListDevTasksParams[] = [
    {
      due_start_date: ymdOf(windowStart),
      due_end_date: ymdOf(windowEnd),
    },
  ];

  const overdueEnd = ymdOf(windowStart - DAY_MS);
  for (const status of OPEN_STATUSES) {
    scopes.push({ status, due_end_date: overdueEnd });
  }
  return scopes;
}

function ymdOf(ms: number): string {
  const d = new Date(ms);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/**
 * 任务在时间轴上的落点日期。
 * 未完成任务用截止日；已完成任务没有截止日时退回更新日。
 * 两者都没有 → 不上轴（进未排期池）。
 */
export function roadmapAnchor(task: DevTask): string | null {
  if (task.due_date) return task.due_date;
  if (task.status === '已完成' && task.updated_at) {
    return task.updated_at.slice(0, 10);
  }
  return null;
}

/**
 * 画布横轴 = 截止日区间，自适应取数结果。
 * 至少含今天 —— 今天竖线永远在轴上；远期任务不把轴无限拉长。
 */
export function roadmapDomain(
  tasks: DevTask[],
  now: Date = new Date(),
): RoadmapDomain {
  const today = startOfDay(now);
  const anchors = tasks
    .map((t) => roadmapAnchor(t))
    .filter((v): v is string => v !== null)
    .map(parseDay);
  const min = anchors.length ? Math.min(...anchors, today) : today;
  const max = anchors.length ? Math.max(...anchors, today) : today + 7 * DAY_MS;
  const span = MAX_SPAN_DAYS * DAY_MS;
  const start = Math.max(min - DAY_MS, max - span);
  const end = max + DAY_MS;
  return { start, end, days: Math.round((end - start) / DAY_MS) + 1 };
}

/** 某一天在视窗里的起始百分比（该日占一格）。 */
export function roadmapPercent(domain: RoadmapDomain, ms: number): number {
  const index = Math.round((ms - domain.start) / DAY_MS);
  return (index / domain.days) * 100;
}

/** 某一天的结束百分比（该日右边界）。 */
export function roadmapDayEnd(domain: RoadmapDomain, ms: number): number {
  const index = Math.round((ms - domain.start) / DAY_MS);
  return ((index + 1) / domain.days) * 100;
}

/**
 * 条的几何：未完成从今天拉到截止日，逾期从截止日拖回今天，已完成以更新日收尾。
 * 超出轴的部分截断（远期任务不越出画布）。
 */
export function roadmapBar(
  task: DevTask,
  domain: RoadmapDomain,
  today: number,
): RoadmapBar {
  const anchor = roadmapAnchor(task);
  if (!anchor) return { left: 0, width: 0, tone: 'active' };
  const anchorMs = parseDay(anchor);

  let left: number;
  let right: number;
  let tone: RoadmapBarTone;

  if (task.status === '已完成') {
    left = Math.max(roadmapPercent(domain, anchorMs - 3 * DAY_MS), 0);
    right = roadmapDayEnd(domain, anchorMs);
    tone = 'done';
  } else if (anchorMs < today) {
    left = Math.max(roadmapPercent(domain, anchorMs), 0);
    right = roadmapDayEnd(domain, today);
    tone = 'overdue';
  } else {
    left = Math.max(roadmapPercent(domain, today), 0);
    right = roadmapDayEnd(domain, anchorMs);
    tone = 'active';
  }

  const width = Math.min(Math.max(right - left, 0.8), 100 - left);
  return { left, width, tone };
}

/**
 * 按 spec 分组：spec 自身一行，其子任务紧随其后；
 * 无 spec 归属的任务归入"独立任务"；已完成任务单列一组。
 */
export function roadmapGroups(
  tasks: DevTask[],
  domain: RoadmapDomain,
  now: Date = new Date(),
): RoadmapGroup[] {
  const today = startOfDay(now);
  const live = tasks.filter((t) => !t.is_deleted);
  const groups: RoadmapGroup[] = [];

  for (const spec of live.filter((t) => t.kind === 'spec')) {
    const rows: RoadmapRow[] = [];
    if (roadmapAnchor(spec)) {
      rows.push({ task: spec, bar: roadmapBar(spec, domain, today) });
    }
    for (const child of live.filter((t) => t.parent_slug === spec.slug)) {
      if (roadmapAnchor(child)) {
        rows.push({ task: child, bar: roadmapBar(child, domain, today) });
      }
    }
    if (rows.length) groups.push({ key: spec.slug, label: spec.title ?? spec.slug, rows });
  }

  const loose = live.filter(
    (t) =>
      t.kind === 'subtask' &&
      !t.parent_slug &&
      t.status !== '已完成' &&
      roadmapAnchor(t),
  );
  if (loose.length) {
    groups.push({
      key: 'loose',
      label: '独立任务',
      rows: loose.map((task) => ({
        task,
        bar: roadmapBar(task, domain, today),
      })),
    });
  }

  const done = live.filter((t) => t.status === '已完成' && roadmapAnchor(t));
  if (done.length) {
    groups.push({
      key: 'done',
      label: '已完成',
      rows: done.map((task) => ({
        task,
        bar: roadmapBar(task, domain, today),
      })),
    });
  }

  return groups;
}

/** 没有落点的任务 —— 进未排期池。 */
export function roadmapUnscheduled(tasks: DevTask[]): DevTask[] {
  return tasks.filter(
    (t) => !t.is_deleted && t.status !== '已完成' && !roadmapAnchor(t),
  );
}

/** 刻度：每 7 天一个标签。 */
export function roadmapTicks(domain: RoadmapDomain): RoadmapTick[] {
  const ticks: RoadmapTick[] = [];
  for (let i = 0; i < domain.days; i += 7) {
    const d = new Date(domain.start + i * DAY_MS);
    ticks.push({
      left: (i / domain.days) * 100,
      label: `${d.getMonth() + 1}/${d.getDate()}`,
    });
  }
  return ticks;
}

/** 网格线：每天一条（返回该日起始的百分比位置）。 */
export function roadmapDayLines(domain: RoadmapDomain): number[] {
  const lines: number[] = [];
  for (let i = 0; i < domain.days; i++) {
    lines.push((i / domain.days) * 100);
  }
  return lines;
}

/** 今天竖线的位置（百分比）。 */
export function roadmapTodayPercent(
  domain: RoadmapDomain,
  now: Date = new Date(),
): number {
  return roadmapPercent(domain, startOfDay(now));
}

/** 排到今天（把无截止日的任务钉到今天）。 */
export function todayDueDate(now: Date = new Date()): string {
  return todayString(now);
}

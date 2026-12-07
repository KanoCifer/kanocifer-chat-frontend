import { describe, it, expect } from 'vitest';
import {
  MAX_SPAN_DAYS,
  parseDay,
  roadmapAnchor,
  roadmapBar,
  roadmapDayEnd,
  roadmapDayLines,
  roadmapDomain,
  roadmapGroups,
  roadmapPercent,
  roadmapScope,
  roadmapTicks,
  roadmapTodayPercent,
  roadmapUnscheduled,
  startOfDay,
  startOfNaturalWeek,
} from '../roadmap';
import type { DevTask } from '@/features/todos/api';

const NOW = new Date(2026, 5, 15); // 2026-06-15（周一）
const DAY_MS = 86400000;

function makeTask(overrides: Partial<DevTask> = {}): DevTask {
  return {
    id: '1',
    slug: 'task-1',
    title: 'task',
    type: '功能需求',
    priority: 'P2 中',
    status: '待评估',
    scope: '',
    user_id: 1,
    sort_order: 0,
    is_deleted: false,
    created_at: '2026-06-01T00:00:00.000Z',
    updated_at: '2026-06-01T00:00:00.000Z',
    kind: 'subtask',
    parent_slug: null,
    ...overrides,
  };
}

const day = (offset: number) => {
  const d = new Date(NOW);
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

describe('startOfDay / parseDay', () => {
  it('都归零到当日 00:00', () => {
    expect(startOfDay(NOW)).toBe(parseDay('2026-06-15'));
  });
});

describe('startOfNaturalWeek', () => {
  it('周一为一周起点', () => {
    expect(startOfNaturalWeek(NOW)).toBe(parseDay('2026-06-15'));
  });

  it('周日回退到上一个周一', () => {
    const sunday = new Date(2026, 5, 21);
    expect(startOfNaturalWeek(sunday)).toBe(parseDay('2026-06-15'));
  });
});

describe('roadmapScope', () => {
  it('week = 本周周一至周日到期', () => {
    const scopes = roadmapScope('week', NOW);
    expect(scopes[0]).toEqual({
      due_start_date: '2026-06-15',
      due_end_date: '2026-06-21',
    });
  });

  it('future = 未来 4 周（含今天）到期', () => {
    const scopes = roadmapScope('future', NOW);
    expect(scopes[0]).toEqual({
      due_start_date: '2026-06-15',
      due_end_date: '2026-07-12',
    });
  });

  it('窗口视图补齐窗口前逾期的未完成任务，按状态分次取', () => {
    const scopes = roadmapScope('week', NOW);
    expect(scopes.slice(1)).toEqual([
      { status: '待评估', due_end_date: '2026-06-14' },
      { status: '待排期', due_end_date: '2026-06-14' },
      { status: '进行中', due_end_date: '2026-06-14' },
      { status: '已搁置', due_end_date: '2026-06-14' },
    ]);
  });

  it('all = 按创建日下界取全量，避开后端默认的两周窗口', () => {
    const scopes = roadmapScope('all', NOW);
    expect(scopes).toHaveLength(1);
    expect(scopes[0]!.start_date).toBe('2000-01-01');
    expect(scopes[0]!.due_start_date).toBeUndefined();
  });
});

describe('roadmapAnchor', () => {
  it('未完成任务用截止日', () => {
    expect(roadmapAnchor(makeTask({ due_date: '2026-06-20' }))).toBe('2026-06-20');
  });

  it('已完成任务没有截止日时退回更新日', () => {
    const task = makeTask({
      status: '已完成',
      updated_at: '2026-06-10T08:00:00.000Z',
    });
    expect(roadmapAnchor(task)).toBe('2026-06-10');
  });

  it('两者都没有 → 不上轴', () => {
    expect(roadmapAnchor(makeTask())).toBeNull();
  });
});

describe('roadmapDomain', () => {
  it('自适应截止日区间，且始终含今天', () => {
    const tasks = [
      makeTask({ slug: 'a', due_date: day(-3) }),
      makeTask({ slug: 'b', due_date: day(10) }),
    ];
    const d = roadmapDomain(tasks, NOW);
    expect(d.start).toBeLessThanOrEqual(startOfDay(NOW));
    expect(d.end).toBeGreaterThanOrEqual(startOfDay(NOW));
    expect(d.days).toBe(Math.round((d.end - d.start) / DAY_MS) + 1);
  });

  it('远期任务不会把轴拉得过长', () => {
    const tasks = [makeTask({ slug: 'a', due_date: day(400) })];
    const d = roadmapDomain(tasks, NOW);
    expect(d.days).toBeLessThanOrEqual(MAX_SPAN_DAYS + 2);
  });

  it('没有任务时给一个默认窗口', () => {
    const d = roadmapDomain([], NOW);
    expect(d.days).toBeGreaterThan(0);
  });
});

describe('roadmapPercent / roadmapDayEnd', () => {
  const domain = roadmapDomain([makeTask({ due_date: day(2) })], NOW);

  it('首日起于 0%，末日收在 100%', () => {
    expect(roadmapPercent(domain, domain.start)).toBe(0);
    expect(roadmapDayEnd(domain, domain.end)).toBe(100);
  });

  it('每一天占一格', () => {
    const dayWidth =
      roadmapDayEnd(domain, domain.start) - roadmapPercent(domain, domain.start);
    expect(dayWidth).toBeCloseTo(100 / domain.days);
  });
});

describe('roadmapBar', () => {
  const tasks = [makeTask({ slug: 'a', due_date: day(5) })];
  const domain = roadmapDomain(tasks, NOW);
  const today = startOfDay(NOW);

  it('未完成：从今天拉到截止日', () => {
    const bar = roadmapBar(tasks[0]!, domain, today);
    expect(bar.tone).toBe('active');
    expect(bar.left).toBeCloseTo(roadmapPercent(domain, today));
    expect(bar.width).toBeGreaterThan(0);
  });

  it('逾期：从截止日拖回今天', () => {
    const overdue = makeTask({ due_date: day(-2) });
    // 轴要覆盖这条逾期任务，否则它落在轴外
    const axis = roadmapDomain([tasks[0]!, overdue], NOW);
    const bar = roadmapBar(overdue, axis, today);
    expect(bar.tone).toBe('overdue');
    expect(bar.left).toBeCloseTo(
      roadmapPercent(axis, parseDay(day(-2))),
    );
  });

  it('落在轴外的条截到轴边缘', () => {
    const bar = roadmapBar(makeTask({ due_date: day(-2) }), domain, today);
    expect(bar.left).toBe(0);
  });

  it('已完成：以更新日收尾，向前 3 天', () => {
    const bar = roadmapBar(
      makeTask({ status: '已完成', updated_at: `${day(0)}T09:00:00.000Z` }),
      domain,
      today,
    );
    expect(bar.tone).toBe('done');
    expect(bar.width).toBeGreaterThan(0);
  });

  it('无落点 → 宽度 0', () => {
    expect(roadmapBar(makeTask(), domain, today).width).toBe(0);
  });

  it('不越出画布', () => {
    const bar = roadmapBar(
      makeTask({ due_date: day(400) }),
      roadmapDomain([makeTask({ due_date: day(400) })], NOW),
      today,
    );
    expect(bar.left + bar.width).toBeLessThanOrEqual(100);
  });
});

describe('roadmapGroups', () => {
  it('spec 与其子任务同组，独立任务与已完成各成一组', () => {
    const tasks = [
      makeTask({ slug: 'spec-1', kind: 'spec', due_date: day(3) }),
      makeTask({ slug: 'sub-1', parent_slug: 'spec-1', due_date: day(1) }),
      makeTask({ slug: 'loose-1', due_date: day(2) }),
      makeTask({
        slug: 'done-1',
        status: '已完成',
        updated_at: `${day(0)}T09:00:00.000Z`,
      }),
    ];
    const groups = roadmapGroups(tasks, roadmapDomain(tasks, NOW), NOW);

    expect(groups.map((g) => g.key)).toEqual(['spec-1', 'loose', 'done']);
    expect(groups[0]!.rows.map((r) => r.task.slug)).toEqual(['spec-1', 'sub-1']);
    expect(groups[1]!.rows.map((r) => r.task.slug)).toEqual(['loose-1']);
    expect(groups[2]!.rows.map((r) => r.task.slug)).toEqual(['done-1']);
  });

  it('软删除任务不进任何分组', () => {
    const tasks = [
      makeTask({ slug: 'a', due_date: day(1) }),
      makeTask({ slug: 'b', due_date: day(2), is_deleted: true }),
    ];
    const groups = roadmapGroups(tasks, roadmapDomain(tasks, NOW), NOW);
    expect(groups.flatMap((g) => g.rows.map((r) => r.task.slug))).toEqual(['a']);
  });
});

describe('roadmapUnscheduled', () => {
  it('只有无落点且未完成的任务进池', () => {
    const tasks = [
      makeTask({ slug: 'a' }),
      makeTask({ slug: 'b', due_date: day(1) }),
      makeTask({ slug: 'c', status: '已完成' }),
    ];
    expect(roadmapUnscheduled(tasks).map((t) => t.slug)).toEqual(['a']);
  });
});

describe('roadmapTicks / roadmapDayLines', () => {
  it('刻度每 7 天一个，网格线每天一条', () => {
    const domain = roadmapDomain([makeTask({ due_date: day(20) })], NOW);
    const ticks = roadmapTicks(domain);
    const lines = roadmapDayLines(domain);
    expect(ticks.length).toBe(Math.ceil(domain.days / 7));
    expect(lines.length).toBe(domain.days);
    expect(ticks[0]!.left).toBe(0);
    expect(lines[0]).toBe(0);
  });
});

describe('roadmapTodayPercent', () => {
  it('今天落在视窗内的正确位置', () => {
    const domain = roadmapDomain([makeTask({ due_date: day(5) })], NOW);
    const pct = roadmapTodayPercent(domain, NOW);
    expect(pct).toBeGreaterThanOrEqual(0);
    expect(pct).toBeLessThan(100);
  });
});

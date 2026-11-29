import { describe, it, expect } from 'vitest';
import type { DevTask } from '@/features/todos/api';
import {
  CircleDashed,
  ClipboardList,
  Clock,
  ListChecks,
  TriangleAlert,
} from '@lucide/vue';
import {
  pickTaskState,
  TASK_STATE_TONE_CLASS,
  taskDateContext,
} from '@/features/todos/taskState';

const DAY_MS = 86400000;

const makeTask = (overrides: Partial<DevTask> = {}): DevTask =>
  ({
    slug: 'task-1',
    title: '示例任务',
    kind: 'spec',
    ...overrides,
  }) as DevTask;

/** 今天零点 + offset 天，返回可直接被 new Date() 解析的 ISO 串。 */
const isoAt = (offsetDays: number): string => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setTime(d.getTime() + offsetDays * DAY_MS);
  return d.toISOString();
};

describe('pickTaskState', () => {
  it('无截止日期 → CircleDashed / muted', () => {
    const state = pickTaskState(makeTask({ due_date: null }));
    expect(state.icon).toBe(CircleDashed);
    expect(state.tone).toBe('muted');
  });

  it('已逾期 → TriangleAlert / danger', () => {
    const state = pickTaskState(makeTask({ due_date: isoAt(-1) }));
    expect(state.icon).toBe(TriangleAlert);
    expect(state.tone).toBe('danger');
  });

  it('3 天内到期 → Clock / warning（含今天到期，不算逾期）', () => {
    for (const offset of [0, 1, 3]) {
      const state = pickTaskState(makeTask({ due_date: isoAt(offset) }));
      expect(state.icon).toBe(Clock);
      expect(state.tone).toBe('warning');
    }
  });

  it('超过 3 天 → 按 kind 分流：subtask → ListChecks / accent，spec → ClipboardList / muted', () => {
    const due = isoAt(10);
    const subtask = pickTaskState(makeTask({ due_date: due, kind: 'subtask' }));
    expect(subtask.icon).toBe(ListChecks);
    expect(subtask.tone).toBe('accent');

    const spec = pickTaskState(makeTask({ due_date: due, kind: 'spec' }));
    expect(spec.icon).toBe(ClipboardList);
    expect(spec.tone).toBe('muted');
  });

  it('无效 due_date → 按 kind 分流', () => {
    const state = pickTaskState(makeTask({ due_date: 'not-a-date' }));
    expect(state.icon).toBe(ClipboardList);
    expect(state.tone).toBe('muted');
  });

  it('四个色调档位都有语义化 class', () => {
    expect(Object.keys(TASK_STATE_TONE_CLASS).sort()).toEqual([
      'accent',
      'danger',
      'muted',
      'warning',
    ]);
    for (const cls of Object.values(TASK_STATE_TONE_CLASS)) {
      expect(cls).toMatch(/^(bg|text)-/);
    }
  });
});

describe('taskDateContext', () => {
  it('逾期天数向下取整', () => {
    const ctx = taskDateContext(makeTask({ due_date: isoAt(-3.5) }));
    expect(ctx.isOverdue).toBe(true);
    expect(ctx.overdueDays).toBe(3);
  });

  it('未逾期时 overdueDays 为 0', () => {
    const ctx = taskDateContext(makeTask({ due_date: isoAt(5) }));
    expect(ctx.isOverdue).toBe(false);
    expect(ctx.overdueDays).toBe(0);
  });

  it('无 due_date 时 hasDue 为 false', () => {
    const ctx = taskDateContext(makeTask({ due_date: null }));
    expect(ctx.hasDue).toBe(false);
    expect(ctx.isOverdue).toBe(false);
  });
});

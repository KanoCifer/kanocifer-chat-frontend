import { describe, it, expect } from 'vitest';
import {
  V3_STATUSES,
  PRIORITIES,
  STATUS_CYCLE,
  nextStatus,
  priorityWeight,
  todayString,
  tasksByStatus,
  inProgress,
} from '../devTaskPolicy';
import type { DevTask } from '@/features/todos/api';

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
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('V3_STATUSES', () => {
  it('五态齐全且顺序固定', () => {
    expect(V3_STATUSES).toEqual([
      '待评估',
      '待排期',
      '进行中',
      '已搁置',
      '已完成',
    ]);
  });
});

describe('PRIORITIES', () => {
  it('按 P0 → P3 升序', () => {
    expect(PRIORITIES).toEqual(['P0 紧急', 'P1 高', 'P2 中', 'P3 低']);
  });
});

describe('nextStatus', () => {
  it('按 STATUS_CYCLE 推进', () => {
    expect(nextStatus('待评估')).toBe('待排期');
    expect(nextStatus('待排期')).toBe('进行中');
    expect(nextStatus('进行中')).toBe('已完成');
    expect(nextStatus('已完成')).toBe('待评估');
  });

  it('已搁置跳到待排期，不经过进行中', () => {
    expect(nextStatus('已搁置')).toBe('待排期');
    expect(STATUS_CYCLE['已搁置']).toBe('待排期');
  });

  it('每个状态都有映射', () => {
    for (const s of V3_STATUSES) {
      expect(V3_STATUSES).toContain(nextStatus(s));
    }
  });
});

describe('priorityWeight', () => {
  it('P0 权重最低（最靠前）', () => {
    expect(priorityWeight('P0 紧急')).toBe(0);
    expect(priorityWeight('P3 低')).toBe(3);
  });

  it('未知值降级到队尾', () => {
    expect(priorityWeight(undefined)).toBe(9);
    expect(priorityWeight(null)).toBe(9);
  });
});

describe('todayString', () => {
  it('输出 YYYY-MM-DD', () => {
    expect(todayString(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(todayString(new Date(2026, 11, 31))).toBe('2026-12-31');
  });
});

describe('tasksByStatus', () => {
  it('只取指定状态并按 sort_order 升序', () => {
    const tasks = [
      makeTask({ slug: 'c', status: '进行中', sort_order: 2 }),
      makeTask({ slug: 'a', status: '进行中', sort_order: 0 }),
      makeTask({ slug: 'b', status: '待排期', sort_order: 1 }),
    ];
    expect(tasksByStatus(tasks, '进行中').map((t) => t.slug)).toEqual(['a', 'c']);
  });

  it('跳过软删除', () => {
    const tasks = [
      makeTask({ slug: 'a', status: '进行中' }),
      makeTask({ slug: 'b', status: '进行中', is_deleted: true }),
    ];
    expect(tasksByStatus(tasks, '进行中').map((t) => t.slug)).toEqual(['a']);
  });
});

describe('inProgress', () => {
  it('等价于 tasksByStatus(tasks, "进行中")', () => {
    const tasks = [
      makeTask({ slug: 'a', status: '进行中' }),
      makeTask({ slug: 'b', status: '待评估' }),
    ];
    expect(inProgress(tasks).map((t) => t.slug)).toEqual(['a']);
  });
});

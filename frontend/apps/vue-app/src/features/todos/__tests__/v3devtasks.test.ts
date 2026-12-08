import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

const { listMock } = vi.hoisted(() => ({ listMock: vi.fn() }));

vi.mock('@/features/todos/api', () => ({
  devTaskGateway: {
    list: (...args: unknown[]) => listMock(...args),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    hardDelete: vi.fn(),
  },
}));

import { useV3DevTaskStore } from '../stores/v3devtasks';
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
    created_at: '2026-06-01T00:00:00.000Z',
    updated_at: '2026-06-01T00:00:00.000Z',
    ...overrides,
  };
}

function page(tasks: DevTask[], pages: number) {
  return {
    tasks,
    pagination: {
      page: 1,
      per_page: 100,
      total: tasks.length,
      pages,
      has_prev: false,
      has_next: pages > 1,
    },
  };
}

describe('v3devtasks store · 取数', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    listMock.mockReset();
  });

  it('不传条件时显式给下界，避开后端默认的两周窗口', async () => {
    listMock.mockResolvedValue(page([makeTask()], 1));
    const store = useV3DevTaskStore();

    await store.fetchTasks();

    expect(listMock).toHaveBeenCalledTimes(1);
    expect(listMock.mock.calls[0]![0]).toMatchObject({
      start_date: '2000-01-01',
      page: 1,
      per_page: 100,
    });
  });

  it('透传 start_date / end_date', async () => {
    listMock.mockResolvedValue(page([makeTask()], 1));
    const store = useV3DevTaskStore();

    await store.fetchTasks({ start_date: '2026-06-01', end_date: '2026-06-07' });

    expect(listMock.mock.calls[0]![0]).toMatchObject({
      start_date: '2026-06-01',
      end_date: '2026-06-07',
    });
  });

  it('按页取完再一次性替换列表', async () => {
    listMock
      .mockResolvedValueOnce(page([makeTask({ slug: 'a' })], 2))
      .mockResolvedValueOnce(page([makeTask({ slug: 'b' })], 2));
    const store = useV3DevTaskStore();

    await store.fetchTasks();

    expect(listMock).toHaveBeenCalledTimes(2);
    expect(store.tasks.map((t) => t.slug)).toEqual(['a', 'b']);
  });

  it('多于 2 页时第 2 页起通过 Promise.all 并发拉取并保持页序', async () => {
    let releaseP2: (v: unknown) => void = () => {};
    let releaseP3: (v: unknown) => void = () => {};
    listMock
      .mockResolvedValueOnce(page([makeTask({ slug: 'p1' })], 3))
      .mockReturnValueOnce(
        new Promise((resolve) => {
          releaseP2 = resolve;
        }),
      )
      .mockReturnValueOnce(
        new Promise((resolve) => {
          releaseP3 = resolve;
        }),
      );
    const store = useV3DevTaskStore();

    const pending = store.fetchTasks();
    // 等第 1 页微任务完成后，第 2、3 页应同时发出而不互相阻塞
    await vi.waitFor(() => expect(listMock).toHaveBeenCalledTimes(3));
    expect(listMock.mock.calls[1]![0]).toMatchObject({ page: 2, per_page: 100 });
    expect(listMock.mock.calls[2]![0]).toMatchObject({ page: 3, per_page: 100 });

    // 即使第 3 页先返回，最终顺序仍按第 1、2、3 页拼接
    releaseP3(page([makeTask({ slug: 'p3' })], 3));
    releaseP2(page([makeTask({ slug: 'p2' })], 3));
    await pending;

    expect(store.tasks.map((t) => t.slug)).toEqual(['p1', 'p2', 'p3']);
  });

  it('多个取数范围合并成一份列表，同一 slug 只留一条', async () => {
    listMock.mockImplementation(
      (params: { due_start_date?: string }) =>
        Promise.resolve(
          params.due_start_date
            ? page([makeTask({ slug: 'a' })], 1)
            : page([makeTask({ slug: 'a', title: '新' }), makeTask({ slug: 'b' })], 1),
        ),
    );
    const store = useV3DevTaskStore();

    await store.fetchTasks([
      { due_start_date: '2026-06-15', due_end_date: '2026-06-21' },
      { status: '进行中', due_end_date: '2026-06-14' },
    ]);

    expect(listMock).toHaveBeenCalledTimes(2);
    expect(listMock.mock.calls[0]![0]).toMatchObject({
      due_start_date: '2026-06-15',
      due_end_date: '2026-06-21',
      page: 1,
      per_page: 100,
    });
    expect(listMock.mock.calls[1]![0]).toMatchObject({
      status: '进行中',
      due_end_date: '2026-06-14',
    });
    expect(store.tasks.map((t) => t.slug)).toEqual(['a', 'b']);
    expect(store.tasks[0]!.title).toBe('新');
  });

  it('不传范围时沿用上次的取数条件', async () => {
    listMock.mockResolvedValue(page([makeTask()], 1));
    const store = useV3DevTaskStore();

    await store.fetchTasks({ due_start_date: '2026-06-15' });
    listMock.mockClear();
    await store.fetchTasks();

    expect(listMock).toHaveBeenCalledTimes(1);
    expect(listMock.mock.calls[0]![0]).toMatchObject({
      due_start_date: '2026-06-15',
    });
  });

  it('取数期间标记 refreshing，结束后复位', async () => {
    let release: (v: unknown) => void = () => {};
    listMock.mockReturnValue(
      new Promise((resolve) => {
        release = resolve;
      }),
    );
    const store = useV3DevTaskStore();

    const pending = store.fetchTasks();
    expect(store.refreshing).toBe(true);

    release(page([makeTask()], 1));
    await pending;
    expect(store.refreshing).toBe(false);
  });

  it('软删除的任务不进列表', async () => {
    listMock.mockResolvedValue(
      page([makeTask({ slug: 'a' }), makeTask({ slug: 'b', is_deleted: true })], 1),
    );
    const store = useV3DevTaskStore();

    await store.fetchTasks();

    expect(store.tasks.map((t) => t.slug)).toEqual(['a']);
  });
});

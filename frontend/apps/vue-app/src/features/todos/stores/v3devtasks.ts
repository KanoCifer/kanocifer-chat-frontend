import { devTaskGateway } from '@/features/todos/api';
import type {
  CreateDevTaskPayload,
  DevTask,
  ListDevTasksParams,
  UpdateDevTaskPayload,
} from '@/features/todos/api';
import { useNotificationStore } from '@/stores';
import { defineStore } from 'pinia';
import { ref } from 'vue';
import {
  nextStatus,
  V3_STATUSES,
} from '@/features/todos/composables/devTaskPolicy';

export { V3_STATUSES };

/** 单页条数 —— 按页取完，不靠一个大 per_page 硬撑。 */
const PAGE_SIZE = 100;

/** 翻页上限（100 × 50 = 5000 条），防止后端 pages 异常时死循环。 */
const MAX_PAGES = 50;

/**
 * 默认取全量。
 * 后端在 start_date / end_date 都不传时，只返回 created_at 落在前后两周内的任务；
 * 显式给一个下界才能拿到完整集合。
 */
const DEFAULT_SCOPE: ListDevTasksParams = { start_date: '2000-01-01' };

export const useV3DevTaskStore = defineStore('v3-devtasks', () => {
  const tasks = ref<DevTask[]>([]);
  const loading = ref(false);
  /** 后台刷新中 —— 首次加载走 loading，之后的刷新是静默替换，但要有反馈。 */
  const refreshing = ref(false);
  /** 在途请求数 —— 并行取数按计数收尾，不让早返回的请求提前清掉状态。 */
  let pending = 0;
  /** 上次用的取数范围 —— 更新失败回滚时沿用它，不把当前视窗换成全量。 */
  let lastScopes: ListDevTasksParams[] = [DEFAULT_SCOPE];
  /** 取数序号 —— 快速切视窗时只认最后一次结果。 */
  let requestSeq = 0;
  const notifier = useNotificationStore();

  /** 单个取数范围：先取第 1 页拿到总页数，再并发拉取剩余页，避免单请求条数不够时静默截断。 */
  async function fetchScope(scope: ListDevTasksParams): Promise<DevTask[]> {
    const first = await devTaskGateway.list({
      ...scope,
      page: 1,
      per_page: PAGE_SIZE,
    });
    const totalPages = Math.min(first.pagination?.pages ?? 1, MAX_PAGES);
    if (!(totalPages > 1)) return first.tasks;

    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        devTaskGateway.list({
          ...scope,
          page: i + 2,
          per_page: PAGE_SIZE,
        }),
      ),
    );
    return [first, ...rest].flatMap((res) => res.tasks);
  }

  /**
   * 按后端条件取任务列表。
   * 传入多个取数范围时并行取、合并去重（同一 slug 只留一条）。
   * 不传范围时沿用上次的 —— 更新失败回滚不该把当前视窗换成全量。
   */
  async function fetchTasks(
    scopes?: ListDevTasksParams | ListDevTasksParams[],
  ): Promise<void> {
    // 首次加载显示骨架屏（loading=true），后续刷新静默替换（loading 不变）
    const isFirstLoad = tasks.value.length === 0;
    if (isFirstLoad) loading.value = true;
    pending += 1;
    refreshing.value = true;
    const effective = scopes
      ? Array.isArray(scopes)
        ? scopes
        : [scopes]
      : lastScopes;
    lastScopes = effective;
    const seq = ++requestSeq;
    try {
      const collected = await Promise.all(effective.map(fetchScope));
      if (seq !== requestSeq) return;
      const merged = new Map<string, DevTask>();
      for (const list of collected) {
        for (const task of list) merged.set(task.slug, task);
      }
      tasks.value = [...merged.values()].filter((t) => !t.is_deleted);
    } catch (err) {
      if (err instanceof Error) {
        notifier.error(err.message);
      } else {
        notifier.error('获取任务失败');
      }
      console.error('fetch v3 devtasks error:', err);
    } finally {
      pending -= 1;
      if (pending <= 0) {
        pending = 0;
        refreshing.value = false;
      }
      if (isFirstLoad) loading.value = false;
    }
  }

  async function createTask(
    payload: CreateDevTaskPayload,
  ): Promise<DevTask | null> {
    try {
      const task = await devTaskGateway.create(payload);
      tasks.value = [task, ...tasks.value];
      return task;
    } catch (err) {
      if (err instanceof Error) {
        notifier.error(err.message);
      } else {
        notifier.error('创建任务失败');
      }
      console.error('create v3 devtask error:', err);
      return null;
    }
  }

  async function updateTask(
    slug: string,
    patch: UpdateDevTaskPayload,
  ): Promise<boolean> {
    // 乐观更新：只替换目标条目，其它元素引用保持不变。
    const idx = tasks.value.findIndex((t) => t.slug === slug);
    if (idx >= 0) {
      const next = tasks.value.slice();
      next[idx] = { ...next[idx], ...patch };
      tasks.value = next;
    }
    try {
      await devTaskGateway.update(slug, patch);
      return true;
    } catch (err) {
      // 后端失败 → 回滚
      await fetchTasks();
      if (err instanceof Error) {
        notifier.error(err.message);
      } else {
        notifier.error('更新任务失败');
      }
      console.error('update v3 devtask error:', err);
      return false;
    }
  }

  async function cycleStatus(slug: string): Promise<void> {
    const t = tasks.value.find((x) => x.slug === slug);
    if (!t) return;
    await updateTask(slug, { status: nextStatus(t.status) });
  }

  /** 软删除（默认删除语义）。UI 上"永久删除"调用 hardDeleteTask。 */
  async function deleteTask(slug: string): Promise<void> {
    try {
      await devTaskGateway.remove(slug);
      tasks.value = tasks.value.filter((t) => t.slug !== slug);
    } catch (err) {
      console.error('delete v3 devtask error:', err);
      notifier.error('删除任务失败');
    }
  }

  async function hardDeleteTask(slug: string): Promise<void> {
    try {
      await devTaskGateway.hardDelete(slug);
      tasks.value = tasks.value.filter((t) => t.slug !== slug);
    } catch (err) {
      console.error('hard delete v3 devtask error:', err);
      notifier.error('永久删除失败');
    }
  }

  return {
    tasks,
    loading,
    refreshing,
    V3_STATUSES,
    fetchTasks,
    createTask,
    updateTask,
    cycleStatus,
    deleteTask,
    hardDeleteTask,
  };
});

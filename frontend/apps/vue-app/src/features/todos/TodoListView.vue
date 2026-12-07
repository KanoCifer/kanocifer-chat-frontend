<template>
  <!-- 开发任务 · 排期轴 —— 组织维度是时间：一条任务 = 时间轴上的一段。 -->
  <div
    class="bg-page relative flex h-screen w-full flex-col overflow-hidden text-ink max-lg:[--lane-w:9rem]"
    style="--lane-w: 13rem"
  >
    <!-- ── 取数进度条 ── -->
    <div
      v-if="busy"
      class="pointer-events-none absolute inset-x-0 top-0 z-20 h-0.5 overflow-hidden"
      aria-hidden="true"
    >
      <div class="refreshing-bar bg-accent/70 h-full w-1/3"></div>
    </div>

    <!-- ── 顶栏 ── -->
    <header
      class="bg-surface/60 border-border flex h-14 shrink-0 items-center gap-3 border-b px-5 backdrop-blur"
    >
      <div class="flex shrink-0 items-baseline gap-2">
        <span class="text-ink text-[15px] font-semibold tracking-tight">DevTask</span>
        <span class="text-muted text-xs">排期</span>
      </div>

      <!-- 视窗切换 -->
      <div
        class="bg-card border-border ml-1 flex h-8 shrink-0 items-center gap-0.5 rounded-lg border p-0.5"
        role="group"
        aria-label="时间视窗"
      >
        <button
          v-for="r in ROADMAP_RANGES"
          :key="r.key"
          type="button"
          :title="r.hint"
          :aria-pressed="range === r.key"
          :class="[
            'focus-visible:ring-ring h-7 rounded-md px-3 text-xs transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none',
            range === r.key ? 'bg-accent/15 text-ink' : 'text-muted hover:text-ink',
          ]"
          @click="switchRange(r.key)"
        >
          {{ r.label }}
        </button>
      </div>

      <!-- 图例 -->
      <div class="text-muted ml-auto hidden items-center gap-4 text-[11px] lg:flex">
        <span class="flex items-center gap-1.5">
          <span class="bg-accent/40 h-2 w-4 rounded-full"></span>剩余
        </span>
        <span class="flex items-center gap-1.5">
          <span class="bg-destructive/50 h-2 w-4 rounded-full"></span>已逾期
        </span>
        <span class="flex items-center gap-1.5">
          <span class="bg-success/50 h-2 w-4 rounded-full"></span>已完成
        </span>
      </div>

      <!-- 操作 -->
      <div class="flex shrink-0 items-center gap-1">
        <button
          type="button"
          class="focus-visible:ring-ring text-muted hover:text-ink hover:bg-surface rounded-md p-2 transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50"
          title="刷新任务列表"
          aria-label="刷新任务列表"
          :disabled="busy"
          @click="refresh()"
        >
          <RotateCcw
            class="h-4 w-4"
            :class="busy ? 'animate-spin' : ''"
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          class="focus-visible:ring-ring text-muted hover:text-ink hover:bg-surface rounded-md p-2 transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none"
          title="签发 MCP 服务 Token"
          aria-label="签发 MCP 服务 Token"
          @click="mcpTokenOpen = true"
        >
          <KeyRound class="h-4 w-4" aria-hidden="true" />
        </button>
        <Button size="sm" @click="openCreate">
          <Plus class="h-3.5 w-3.5" aria-hidden="true" />
          新建任务
        </Button>
      </div>
    </header>

    <!-- ── 未登录 ── -->
    <div
      v-if="!isAuthenticated"
      class="flex flex-1 flex-col items-center justify-center gap-3 text-center"
    >
      <KanbanSquare class="text-muted/40 h-12 w-12" aria-hidden="true" />
      <p class="text-ink text-lg font-medium">请登录后使用开发任务</p>
      <p class="text-muted max-w-xs text-sm">
        开发任务看板用于管理个人的开发任务，需登录后启用。
      </p>
      <Button class="mt-1 px-5 py-2" @click="router.push('/login')">
        去登录
      </Button>
    </div>

    <!-- ── 加载态 ── -->
    <div v-else-if="store.loading" class="flex min-h-0 flex-1">
      <div class="border-border/60 w-[var(--lane-w)] shrink-0 border-r p-4">
        <div class="bg-surface h-3 w-20 animate-pulse rounded"></div>
        <div class="bg-surface mt-2 h-2.5 w-24 animate-pulse rounded"></div>
      </div>
      <RoadmapSkeleton />
    </div>

    <!-- ── 主体 ── -->
    <div v-else class="relative flex min-h-0 flex-1" :aria-busy="busy">
      <div
        class="flex min-h-0 flex-1 transition-opacity duration-200"
        :class="busy ? 'opacity-40' : 'opacity-100'"
      >
        <RoadmapPool :tasks="unscheduled" @schedule="handleSchedule" />
        <RoadmapTimeline
          :tasks="tasks"
          :selected-slug="detailTask?.slug ?? null"
          @open="openDetail"
        />
      </div>

      <!-- 取数遮罩：切换视窗 / 刷新时主区域给出明确的加载态 -->
      <div
        v-if="busy"
        class="absolute inset-0 z-10 bg-page/45 backdrop-blur-[2px] lg:pl-72"
        aria-hidden="true"
      >
        <RoadmapSkeleton />
      </div>
    </div>

    <!-- ── 详情悬浮卡 ── -->
    <TaskDetailCard
      :open="detailOpen"
      :task="detailTask"
      :anchor-slug="detailTask?.slug ?? null"
      @close="detailOpen = false"
      @set-status="handleSetStatus"
      @edit="openEdit"
      @delete="handleDelete"
    />

    <!-- ── 新建 / 编辑 ── -->
    <DevTaskModal
      :open="modalOpen"
      :task="editingTask"
      @close="modalOpen = false"
      @save-create="handleCreate"
      @save-update="handleUpdate"
      @hard-delete="handleHardDelete"
    />

    <!-- ── MCP Token ── -->
    <McpTokenModal :open="mcpTokenOpen" @close="mcpTokenOpen = false" />

    <!-- ── 删除确认 ── -->
    <ConfirmDialog
      :open="deleteConfirmOpen"
      title="删除任务？"
      message="任务将被标记为已删除，可从后端恢复。"
      confirm-text="删除"
      cancel-text="取消"
      variant="default"
      @close="deleteConfirmOpen = false"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { KanbanSquare, KeyRound, Plus, RotateCcw } from '@lucide/vue';
import { storeToRefs } from 'pinia';
import { Button, ConfirmDialog } from '@/components';
import { useAuthStore } from '@/features/auth';
import { useV3DevTaskStore } from '@/features/todos/stores/v3devtasks';
import type {
  CreateDevTaskPayload,
  DevTask,
  DevTaskStatus,
  UpdateDevTaskPayload,
} from '@/features/todos/api';
import DevTaskModal from '@/features/todos/components/DevTaskModal.vue';
import McpTokenModal from '@/features/todos/components/McpTokenModal.vue';
import RoadmapPool from '@/features/todos/components/RoadmapPool.vue';
import RoadmapSkeleton from '@/features/todos/components/RoadmapSkeleton.vue';
import RoadmapTimeline from '@/features/todos/components/RoadmapTimeline.vue';
import TaskDetailCard from '@/features/todos/components/TaskDetailCard.vue';
import {
  ROADMAP_RANGES,
  roadmapScope,
  roadmapUnscheduled,
  todayDueDate,
  type RoadmapRange,
} from '@/features/todos/composables/roadmap';

const auth = useAuthStore();
const router = useRouter();
const store = useV3DevTaskStore();
const { tasks } = storeToRefs(store);

const isAuthenticated = computed(() => auth.isAuthenticated);
/** 取数进行中 —— 首次加载或后台刷新。 */
const busy = computed(() => store.loading || store.refreshing);
const range = ref<RoadmapRange>('future');
const unscheduled = computed(() => roadmapUnscheduled(tasks.value));

/**
 * 视窗 = 取数范围：后端按 due_date 过滤，
 * 所以"本周"是本周到期的任务，"未来 4 周"是未来 4 周到期的。
 */
function switchRange(next: RoadmapRange) {
  if (next === range.value) return;
  range.value = next;
  if (isAuthenticated.value) store.fetchTasks(roadmapScope(next));
}

function refresh() {
  store.fetchTasks(roadmapScope(range.value));
}

// ── 详情抽屉 ──
const detailOpen = ref(false);
const detailTask = ref<DevTask | null>(null);

function openDetail(slug: string) {
  detailTask.value = tasks.value.find((t) => t.slug === slug) ?? null;
  detailOpen.value = true;
}

async function handleSetStatus(slug: string, status: DevTaskStatus) {
  await store.updateTask(slug, { status });
  detailTask.value = tasks.value.find((t) => t.slug === slug) ?? null;
}

// ── 新建 / 编辑 ──
const modalOpen = ref(false);
const editingTask = ref<DevTask | null>(null);
const mcpTokenOpen = ref(false);

function openCreate() {
  editingTask.value = null;
  modalOpen.value = true;
}

function openEdit(slug: string) {
  editingTask.value = tasks.value.find((t) => t.slug === slug) ?? null;
  detailOpen.value = false;
  modalOpen.value = true;
}

async function handleCreate(payload: CreateDevTaskPayload) {
  const task = await store.createTask(payload);
  if (task) modalOpen.value = false;
}

async function handleUpdate(slug: string, payload: UpdateDevTaskPayload) {
  const ok = await store.updateTask(slug, payload);
  if (ok) modalOpen.value = false;
}

async function handleHardDelete(slug: string) {
  await store.hardDeleteTask(slug);
  modalOpen.value = false;
}

// ── 删除（软删） ──
const deleteConfirmOpen = ref(false);
const pendingDeleteSlug = ref<string | null>(null);

function handleDelete(slug: string) {
  pendingDeleteSlug.value = slug;
  deleteConfirmOpen.value = true;
}

async function confirmDelete() {
  const slug = pendingDeleteSlug.value;
  deleteConfirmOpen.value = false;
  pendingDeleteSlug.value = null;
  if (!slug) return;
  await store.deleteTask(slug);
  detailOpen.value = false;
}

/** 未排期任务点一下 → 钉到今天。 */
async function handleSchedule(slug: string) {
  await store.updateTask(slug, { due_date: todayDueDate() });
}

onMounted(() => {
  // 未登录时不请求 devtask：拦截器会反复打 v3/dev-task/token 形成循环
  if (isAuthenticated.value) store.fetchTasks(roadmapScope(range.value));
});
</script>

<style scoped>
.refreshing-bar {
  animation: refreshing-slide 1.1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}

@keyframes refreshing-slide {
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(400%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .refreshing-bar {
    animation: none;
    width: 100%;
    opacity: 0.4;
  }
}
</style>

<template>
  <!--
    排期工作台顶栏 —— /todos 不叠全站 nav（见 layouts/FooterToggle 的
    SELF_NAVIGATED_ROUTES），这里是唯一出口：返回主页 + 视窗切换 + 操作。
  -->
  <header class="bg-surface/60 border-border shrink-0 border-b backdrop-blur">
    <div class="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-5">
      <!-- 返回主页：全站 nav 在本页隐藏，工作台需要自己的出口 -->
      <RouterLink
        to="/"
        aria-label="返回主页"
        title="返回主页"
        class="group text-muted hover:text-ink hover:bg-surface hover:border-accent/40 focus-visible:ring-ring flex h-9 shrink-0 items-center gap-1.5 rounded-lg border-border/70 border px-2.5 text-[13px] transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none"
      >
        <House
          class="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:-translate-x-0.5 motion-reduce:transition-none"
          aria-hidden="true"
        />
        主页
      </RouterLink>

      <!-- 标题 -->
      <h1 class="flex min-w-0 items-baseline gap-2">
        <span
          class="text-ink font-serif truncate text-[15px] font-semibold tracking-tight"
        >
          开发任务
        </span>
        <span
          class="text-muted font-family-averia hidden shrink-0 text-[11px] tracking-wide sm:inline"
        >
          DevTask
        </span>
      </h1>

      <!-- 视窗切换：宽屏内联在标题右侧 -->
      <div class="hidden lg:block">
        <RoadmapRangeSwitch :range="range" @change="emit('change', $event)" />
      </div>

      <div class="ml-auto flex shrink-0 items-center gap-3">
        <!-- 图例：时间轴条形是颜色编码的，这里给解码钥匙 -->
        <div class="text-muted hidden items-center gap-3 text-[11px] lg:flex">
          <span class="flex items-center gap-1.5">
            <span
              class="bg-accent/40 h-2 w-4 rounded-full"
              aria-hidden="true"
            ></span>
            剩余
          </span>
          <span class="flex items-center gap-1.5">
            <span
              class="bg-destructive/50 h-2 w-4 rounded-full"
              aria-hidden="true"
            ></span>
            已逾期
          </span>
          <span class="flex items-center gap-1.5">
            <span
              class="bg-success/50 h-2 w-4 rounded-full"
              aria-hidden="true"
            ></span>
            已完成
          </span>
        </div>

        <!-- 操作 -->
        <div class="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            title="刷新任务列表"
            aria-label="刷新任务列表"
            :disabled="busy"
            @click="emit('refresh')"
          >
            <RotateCcw
              class="h-4 w-4"
              :class="busy ? 'animate-spin' : ''"
              aria-hidden="true"
            />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="签发 MCP 服务 Token"
            aria-label="签发 MCP 服务 Token"
            @click="emit('token')"
          >
            <KeyRound class="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button size="sm" aria-label="新建任务" @click="emit('create')">
            <Plus class="h-3.5 w-3.5" aria-hidden="true" />
            <span class="hidden sm:inline">新建任务</span>
          </Button>
        </div>
      </div>
    </div>

    <!-- 视窗切换：窄屏独占一行，不和标题、操作挤在一行 -->
    <div
      class="border-border flex items-center border-t px-3 py-2 lg:hidden"
    >
      <RoadmapRangeSwitch :range="range" @change="emit('change', $event)" />
    </div>
  </header>
</template>

<script setup lang="ts">
import { House, KeyRound, Plus, RotateCcw } from '@lucide/vue';
import { Button } from '@/components';
import RoadmapRangeSwitch from '@/features/todos/components/RoadmapRangeSwitch.vue';
import type { RoadmapRange } from '@/features/todos/composables/roadmap';

defineProps<{
  range: RoadmapRange;
  /** 取数进行中 —— 刷新按钮禁用 + 旋转。 */
  busy: boolean;
}>();

const emit = defineEmits<{
  change: [range: RoadmapRange];
  refresh: [];
  create: [];
  token: [];
}>();
</script>

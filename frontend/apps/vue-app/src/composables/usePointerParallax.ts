import {
  getCurrentInstance,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type Ref,
} from 'vue';

/**
 * 鼠标视差 —— 把指针位置写成一组 CSS 变量，供背景光斑消费。
 *
 * 写入的变量：
 *   --px-x / --px-y           视差偏移（px，视口中心为 0，最大 ±maxOffset）
 *   --pointer-x / --pointer-y 指针位置（px，viewport 坐标）
 *   --pointer-opacity         0 / 1，控制指针柔光显隐
 *
 * 每帧直接 setProperty，不走 Vue 响应式渲染，避免逐帧 re-render。
 */
export interface PointerParallaxOptions {
  /** 指针到达视口边缘时的最大视差偏移（px） */
  maxOffset?: number;
  /** 每帧向目标逼近的比例，越小越黏 */
  easing?: number;
  /** 是否启用（响应式）；关闭时收回监听并把偏移归零 */
  enabled?: Ref<boolean>;
}

const DEFAULT_MAX_OFFSET = 24;
const DEFAULT_EASING = 0.12;
const SETTLE_OFFSET = 0.05;
const SETTLE_POINTER = 0.5;

export function usePointerParallax(
  target: Ref<HTMLElement | null>,
  options: PointerParallaxOptions = {},
) {
  const maxOffset = options.maxOffset ?? DEFAULT_MAX_OFFSET;
  const easing = options.easing ?? DEFAULT_EASING;
  const enabled = options.enabled ?? ref(true);

  let current = { x: 0, y: 0 };
  let pointer = { x: 0, y: 0 };
  let goal = { x: 0, y: 0 };
  let pointerGoal = { x: 0, y: 0 };
  let frame = 0;
  let listening = false;
  let pointerVisible = false;

  const reducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const write = () => {
    const el = target.value;
    if (!el) return;
    const style = el.style;
    style.setProperty('--px-x', `${current.x.toFixed(2)}px`);
    style.setProperty('--px-y', `${current.y.toFixed(2)}px`);
    style.setProperty('--pointer-x', `${pointer.x.toFixed(1)}px`);
    style.setProperty('--pointer-y', `${pointer.y.toFixed(1)}px`);
    style.setProperty(
      '--pointer-opacity',
      listening && pointerVisible ? '1' : '0',
    );
  };

  const tick = () => {
    current.x += (goal.x - current.x) * easing;
    current.y += (goal.y - current.y) * easing;
    pointer.x += (pointerGoal.x - pointer.x) * easing;
    pointer.y += (pointerGoal.y - pointer.y) * easing;

    const settled =
      Math.abs(goal.x - current.x) < SETTLE_OFFSET &&
      Math.abs(goal.y - current.y) < SETTLE_OFFSET &&
      Math.abs(pointerGoal.x - pointer.x) < SETTLE_POINTER &&
      Math.abs(pointerGoal.y - pointer.y) < SETTLE_POINTER;

    if (settled) {
      current = { x: goal.x, y: goal.y };
      pointer = { x: pointerGoal.x, y: pointerGoal.y };
      frame = 0;
      write();
      return;
    }

    write();
    frame = requestAnimationFrame(tick);
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };

  const handleMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch') {
      pointerVisible = false;
      handleLeave();
      return;
    }
    const width = window.innerWidth || 1;
    const height = window.innerHeight || 1;
    goal = {
      x: (event.clientX / width - 0.5) * 2 * maxOffset,
      y: (event.clientY / height - 0.5) * 2 * maxOffset,
    };
    pointerGoal = { x: event.clientX, y: event.clientY };
    schedule();
  };

  const handleLeave = () => {
    goal = { x: 0, y: 0 };
    pointerGoal = {
      x: (window.innerWidth || 0) / 2,
      y: (window.innerHeight || 0) / 2,
    };
    schedule();
  };

  const handleOut = (event: PointerEvent) => {
    if (!event.relatedTarget) handleLeave();
  };

  const attach = () => {
    if (listening || typeof window === 'undefined') return;
    if (reducedMotion()) {
      write();
      return;
    }
    listening = true;
    pointerVisible = !reducedMotion();
    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerout', handleOut, { passive: true });
    window.addEventListener('blur', handleLeave);
    write();
  };

  const detach = () => {
    if (listening) {
      listening = false;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerout', handleOut);
      window.removeEventListener('blur', handleLeave);
    }
    goal = { x: 0, y: 0 };
    pointerGoal = {
      x: (window.innerWidth || 0) / 2,
      y: (window.innerHeight || 0) / 2,
    };
    current = { x: 0, y: 0 };
    pointer = { x: pointerGoal.x, y: pointerGoal.y };
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    write();
  };

  watch(
    enabled,
    (on) => {
      if (on) attach();
      else detach();
    },
    { immediate: true },
  );

  if (getCurrentInstance()) {
    onMounted(write);
    onBeforeUnmount(detach);
  }

  return { attach, detach };
}

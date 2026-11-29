import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ref } from 'vue';
import { usePointerParallax } from '../usePointerParallax';
import { flushRAF } from '@/test/setup';

const movePointer = (
  clientX: number,
  clientY: number,
  pointerType = 'mouse',
) => {
  const event = Object.assign(
    new MouseEvent('pointermove', { clientX, clientY }),
    {
      pointerType,
    },
  );
  window.dispatchEvent(event);
};

const settle = (frames = 200) => {
  for (let i = 0; i < frames; i += 1) flushRAF();
};

const px = (el: HTMLElement, name: string) =>
  Number.parseFloat(el.style.getPropertyValue(name));

describe('usePointerParallax', () => {
  let el: HTMLDivElement;
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    el = document.createElement('div');
    document.body.appendChild(el);
    originalMatchMedia = window.matchMedia;
  });

  afterEach(() => {
    el.remove();
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
  });

  it('把指针位置写成 CSS 变量', () => {
    usePointerParallax(ref(el), { enabled: ref(true) });

    movePointer(900, 200);
    settle();

    expect(el.style.getPropertyValue('--pointer-opacity')).toBe('1');
    expect(px(el, '--pointer-x')).toBeCloseTo(900, 0);
    expect(px(el, '--pointer-y')).toBeCloseTo(200, 0);
  });

  it('指针在视口右侧时视差偏移为正，左侧为负', () => {
    usePointerParallax(ref(el), { enabled: ref(true) });

    movePointer(window.innerWidth, 0);
    settle();
    expect(px(el, '--px-x')).toBeGreaterThan(0);

    movePointer(0, 0);
    settle();
    expect(px(el, '--px-x')).toBeLessThan(0);
  });

  it('disabled 时不跟踪指针', () => {
    usePointerParallax(ref(el), { enabled: ref(false) });

    movePointer(900, 200);
    settle();

    expect(el.style.getPropertyValue('--pointer-opacity')).toBe('0');
    expect(px(el, '--px-x')).toBe(0);
  });

  it('触屏指针不驱动视差与指针光', () => {
    usePointerParallax(ref(el), { enabled: ref(true) });

    movePointer(900, 200, 'touch');
    settle();

    expect(el.style.getPropertyValue('--pointer-opacity')).toBe('0');
    expect(px(el, '--px-x')).toBe(0);
  });

  it('prefers-reduced-motion 时不跟踪指针', () => {
    window.matchMedia = vi.fn((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;

    usePointerParallax(ref(el), { enabled: ref(true) });

    movePointer(900, 200);
    settle();

    expect(el.style.getPropertyValue('--pointer-opacity')).toBe('0');
    expect(px(el, '--px-x')).toBe(0);
  });
});

<script setup lang="ts">
import { Bookmark, Home, LayoutGrid } from 'lucide-vue-next';
import type { ActiveView } from '@/types/bookmark';

const props = defineProps<{
  activeView: ActiveView;
}>();

const emit = defineEmits<{
  (e: 'navigate', view: ActiveView): void;
}>();

const navItems: Array<{ id: ActiveView; label: string; icon: typeof Home }> = [
  { id: 'home', label: '홈', icon: Home },
  { id: 'bookmarks', label: '전체 북마크', icon: Bookmark },
  { id: 'categories', label: '카테고리', icon: LayoutGrid },
];
</script>

<template>
  <!-- Desktop Left Narrow Rail -->
  <aside
    aria-label="주 메뉴"
    class="hidden md:flex w-[84px] shrink-0 flex-col items-center border-r border-[#ECEFF4] bg-white py-5 select-none"
  >
    <button
      type="button"
      aria-label="BookmarkAI 홈으로 이동"
      class="flex h-11 w-11 items-center justify-center rounded-full bg-[#1E2433] text-lg font-bold tracking-tight text-white shadow-sm transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
      @click="emit('navigate', 'home')"
    >
      B
    </button>

    <nav class="mt-7 flex w-full flex-col items-center gap-5 px-2">
      <button
        v-for="item in navItems"
        :key="item.id"
        type="button"
        :aria-current="props.activeView === item.id ? 'page' : undefined"
        class="group flex w-full flex-col items-center gap-1.5 rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 cursor-pointer"
        @click="emit('navigate', item.id)"
      >
        <span
          :class="[
            'flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-150',
            props.activeView === item.id
              ? 'bg-[#1E2433] text-white shadow-sm'
              : 'bg-[#F0F3F8] text-slate-500 group-hover:bg-slate-200/80 group-hover:text-slate-800',
          ]"
        >
          <component :is="item.icon" class="h-[18px] w-[18px]" />
        </span>
        <span
          :class="[
            'text-[11px] leading-tight whitespace-nowrap transition-colors',
            props.activeView === item.id
              ? 'font-semibold text-slate-900'
              : 'font-medium text-slate-500 group-hover:text-slate-800',
          ]"
        >
          {{ item.label }}
        </span>
      </button>
    </nav>
  </aside>

  <!-- Mobile Bottom Navigation -->
  <nav
    aria-label="모바일 하단 메뉴"
    class="md:hidden fixed bottom-0 inset-x-0 z-40 flex h-16 items-center justify-around border-t border-slate-200 bg-white/95 backdrop-blur-sm px-2"
  >
    <button
      v-for="item in navItems"
      :key="item.id"
      type="button"
      :aria-current="props.activeView === item.id ? 'page' : undefined"
      class="flex min-h-[44px] min-w-[72px] flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-1 cursor-pointer"
      @click="emit('navigate', item.id)"
    >
      <component
        :is="item.icon"
        :class="[
          'h-5 w-5 transition-colors',
          props.activeView === item.id ? 'text-[#1E2433]' : 'text-slate-400',
        ]"
      />
      <span
        :class="[
          'text-[11px] whitespace-nowrap',
          props.activeView === item.id ? 'font-semibold text-[#1E2433]' : 'font-medium text-slate-500',
        ]"
      >
        {{ item.label }}
      </span>
    </button>
  </nav>
</template>

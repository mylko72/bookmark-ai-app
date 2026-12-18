<script setup lang="ts">
import { ChevronDown, LogIn, LogOut, RotateCcw, UserCheck } from 'lucide-vue-next';
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from 'reka-ui';
import DropdownMenu from '@/components/ui/dropdown-menu/DropdownMenu.vue';
import type { UserProfile } from '@/types/bookmark';

const props = defineProps<{
  user: UserProfile;
}>();

const emit = defineEmits<{
  (e: 'openAuth'): void;
  (e: 'logout'): void;
  (e: 'resetDemo'): void;
}>();
</script>

<template>
  <header class="flex items-center justify-between px-5 sm:px-8 pt-5 pb-2">
    <!-- Mobile Brand Lockup -->
    <div class="flex md:hidden items-center gap-2.5">
      <span class="flex h-8 w-8 items-center justify-center rounded-full bg-[#1E2433] text-sm font-bold text-white">
        B
      </span>
      <span class="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">BookmarkAI</span>
    </div>

    <div class="hidden md:block" />

    <!-- User Profile / Login Trigger -->
    <div class="flex items-center gap-2 shrink-0">
      <DropdownMenu v-if="props.user.isLoggedIn" align="end">
        <template #trigger>
          <button
            type="button"
            class="inline-flex h-10 items-center gap-2.5 rounded-full border border-slate-200/90 bg-white pl-1.5 pr-3.5 text-sm font-medium text-slate-800 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.08)] transition-all hover:border-slate-300 hover:bg-slate-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span
              class="flex h-7 w-7 items-center justify-center rounded-full bg-[#EEF2FF] text-xs font-bold text-[#4F46E5]"
            >
              {{ props.user.initial }}
            </span>
            <span class="text-[13px] font-semibold text-slate-800">{{ props.user.name }}</span>
            <ChevronDown class="h-3.5 w-3.5 text-slate-400" />
          </button>
        </template>

        <DropdownMenuLabel class="px-2.5 py-2">
          <p class="text-xs font-semibold text-slate-900">{{ props.user.name }}</p>
          <p class="mt-0.5 truncate text-[11px] text-slate-500">{{ props.user.email }}</p>
        </DropdownMenuLabel>

        <DropdownMenuSeparator class="my-1 h-px bg-slate-100" />

        <DropdownMenuItem
          class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 outline-none hover:bg-slate-100 focus:bg-slate-100 cursor-pointer"
          @select="emit('openAuth')"
        >
          <UserCheck class="h-3.5 w-3.5 text-slate-500" />
          <span>계정 전환 · 소셜 로그인</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 outline-none hover:bg-slate-100 focus:bg-slate-100 cursor-pointer"
          @select="emit('resetDemo')"
        >
          <RotateCcw class="h-3.5 w-3.5 text-slate-500" />
          <span>초기 샘플 데이터 복원</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator class="my-1 h-px bg-slate-100" />

        <DropdownMenuItem
          class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-red-600 outline-none hover:bg-red-50 focus:bg-red-50 cursor-pointer"
          @select="emit('logout')"
        >
          <LogOut class="h-3.5 w-3.5" />
          <span>로그아웃</span>
        </DropdownMenuItem>
      </DropdownMenu>

      <button
        v-else
        type="button"
        class="inline-flex h-10 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 cursor-pointer whitespace-nowrap shrink-0"
        @click="emit('openAuth')"
      >
        <LogIn class="h-3.5 w-3.5 text-indigo-600" />
        <span>로그인 · 시작하기</span>
      </button>
    </div>
  </header>
</template>

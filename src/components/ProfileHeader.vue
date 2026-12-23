<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { ChevronDown, LogOut, RotateCcw, UserCheck, Upload } from 'lucide-vue-next';
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from 'reka-ui';
import DropdownMenu from '@/components/ui/dropdown-menu/DropdownMenu.vue';
import { useAuth } from '@/composables/useAuth';
import { useBookmarkStore } from '@/composables/useBookmarkStore';
import type { UserProfile } from '@/types/bookmark';

const props = defineProps<{
  user: UserProfile;
}>();

const emit = defineEmits<{
  (e: 'openAuth'): void;
  (e: 'logout'): void;
  (e: 'resetDemo'): void;
}>();

const { user: supabaseUser, loading, signInWithGoogle, signOut, initAuth } = useAuth();
const { importBookmarksJson } = useBookmarkStore();
const fileInputRef = ref<HTMLInputElement | null>(null);

onMounted(() => {
  void initAuth();
});

const isLogged = computed(() => {
  return supabaseUser.value !== null || props.user.isLoggedIn;
});

const displayName = computed(() => {
  if (supabaseUser.value) {
    const meta = supabaseUser.value.user_metadata;
    return meta?.full_name || meta?.name || supabaseUser.value.email || 'Google 사용자';
  }
  return props.user.name;
});

const displayEmail = computed(() => {
  if (supabaseUser.value) {
    return supabaseUser.value.email || '';
  }
  return props.user.email;
});

const displayAvatar = computed(() => {
  if (supabaseUser.value) {
    const meta = supabaseUser.value.user_metadata;
    return meta?.avatar_url || meta?.picture;
  }
  return null;
});

const displayInitial = computed(() => {
  const name = displayName.value;
  return name ? name.slice(0, 1).toUpperCase() : 'U';
});

async function handleGoogleLogin() {
  await signInWithGoogle();
}

async function handleLogout() {
  if (supabaseUser.value) {
    await signOut();
  }
  emit('logout');
}

function triggerFileUpload() {
  fileInputRef.value?.click();
}

async function handleFileSelected(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;
  await importBookmarksJson(file);
  target.value = '';
}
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

    <!-- User Profile / Google Login Trigger -->
    <div class="flex items-center gap-2 shrink-0">
      <input
        ref="fileInputRef"
        type="file"
        accept=".json"
        class="hidden"
        @change="handleFileSelected"
      />

      <!-- Logged In State (Supabase User or Local Profile) -->
      <DropdownMenu v-if="isLogged" align="end">
        <template #trigger>
          <button
            type="button"
            class="inline-flex h-10 items-center gap-2.5 rounded-full border border-slate-200/90 bg-white pl-1.5 pr-3.5 text-sm font-medium text-slate-800 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.08)] transition-all hover:border-slate-300 hover:bg-slate-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 cursor-pointer whitespace-nowrap shrink-0"
          >
            <img
              v-if="displayAvatar"
              :src="displayAvatar"
              :alt="displayName"
              class="h-7 w-7 rounded-full object-cover"
              referrerpolicy="no-referrer"
            />
            <span
              v-else
              class="flex h-7 w-7 items-center justify-center rounded-full bg-[#EEF2FF] text-xs font-bold text-[#4F46E5]"
            >
              {{ displayInitial }}
            </span>
            <span class="text-[13px] font-semibold text-slate-800">{{ displayName }}</span>
            <ChevronDown class="h-3.5 w-3.5 text-slate-400" />
          </button>
        </template>

        <DropdownMenuLabel class="px-2.5 py-2">
          <p class="text-xs font-semibold text-slate-900">{{ displayName }}</p>
          <p class="mt-0.5 truncate text-[11px] text-slate-500">{{ displayEmail }}</p>
        </DropdownMenuLabel>

        <DropdownMenuSeparator class="my-1 h-px bg-slate-100" />

        <DropdownMenuItem
          v-if="!supabaseUser"
          class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 outline-none hover:bg-slate-100 focus:bg-slate-100 cursor-pointer"
          @select="emit('openAuth')"
        >
          <UserCheck class="h-3.5 w-3.5 text-slate-500" />
          <span>계정 전환 · 게스트 모드</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 outline-none hover:bg-slate-100 focus:bg-slate-100 cursor-pointer"
          @select="triggerFileUpload"
        >
          <Upload class="h-3.5 w-3.5 text-slate-500" />
          <span>백업 JSON 가져오기</span>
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
          @select="handleLogout"
        >
          <LogOut class="h-3.5 w-3.5" />
          <span>로그아웃</span>
        </DropdownMenuItem>
      </DropdownMenu>

      <!-- Logged Out State: Google Login Button -->
      <button
        v-else
        type="button"
        :disabled="loading"
        class="inline-flex h-10 items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
        @click="handleGoogleLogin"
      >
        <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
          />
        </svg>
        <span>Google로 로그인</span>
      </button>
    </div>
  </header>
</template>

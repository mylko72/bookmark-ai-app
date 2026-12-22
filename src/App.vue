<script setup lang="ts">
import { ref } from 'vue';
import SidebarRail from '@/components/SidebarRail.vue';
import ProfileHeader from '@/components/ProfileHeader.vue';
import HomeWorkspace from '@/components/HomeWorkspace.vue';
import AllBookmarksView from '@/components/AllBookmarksView.vue';
import CategoriesView from '@/components/CategoriesView.vue';
import BookmarkCreateModal from '@/components/BookmarkCreateModal.vue';
import LoginRequiredModal from '@/components/LoginRequiredModal.vue';
import BookmarkDetailDialog from '@/components/BookmarkDetailDialog.vue';
import AuthDialog from '@/components/AuthDialog.vue';
import { AlertCircle, X } from 'lucide-vue-next';
import { useBookmarkStore } from '@/composables/useBookmarkStore';
import type { Bookmark } from '@/types/bookmark';

const {
  categories,
  user,
  activeView,
  syncError,
  navigateTo,
  updateBookmark,
  deleteBookmark,
  loginWithProvider,
  logout,
  resetDemoData,
} = useBookmarkStore();

const selectedBookmark = ref<Bookmark | null>(null);
const isDetailOpen = ref(false);
const isAuthOpen = ref(false);
const isCreateOpen = ref(false);
const isLoginRequiredOpen = ref(false);
const createTargetUrl = ref('');

function handleSelectBookmark(bookmark: Bookmark) {
  selectedBookmark.value = bookmark;
  isDetailOpen.value = true;
}

function handleRequestCreateBookmark(url: string) {
  createTargetUrl.value = url;
  isCreateOpen.value = true;
}

function handleRequestLoginRequired() {
  isLoginRequiredOpen.value = true;
}

function handleSaveBookmark(payload: {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  subCategoryId?: string;
  rating: number;
  isFavorite: boolean;
}) {
  updateBookmark(payload.id, {
    title: payload.title,
    description: payload.description,
    categoryId: payload.categoryId,
    subCategoryId: payload.subCategoryId,
    rating: payload.rating,
    isFavorite: payload.isFavorite,
  });
}

function handleLogin(payload: { provider: 'google' | 'github'; name?: string; email?: string }) {
  loginWithProvider(payload.provider, payload.name, payload.email);
}
</script>

<template>
  <div class="workspace-dot-grid min-h-screen w-full p-0 sm:p-3 lg:p-4">
    <!-- Global DB Error Banner -->
    <div
      v-if="syncError"
      class="fixed top-4 left-1/2 z-50 -translate-x-1/2 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-3 shadow-xl text-xs font-semibold text-red-800"
    >
      <AlertCircle class="h-4 w-4 shrink-0 text-red-600" />
      <span>{{ syncError }}</span>
      <button
        type="button"
        class="rounded-md p-1 hover:bg-red-100 text-red-600 cursor-pointer"
        @click="syncError = null"
      >
        <X class="h-4 w-4" />
      </button>
    </div>

    <div
      class="mx-auto flex min-h-[calc(100vh-1.5rem)] w-full max-w-[1440px] overflow-hidden sm:rounded-[24px] border border-[#E5E8F0] bg-white shadow-[0_12px_40px_-20px_rgba(15,23,42,0.12)]"
    >
      <!-- Narrow Left Rail Sidebar -->
      <SidebarRail :active-view="activeView" @navigate="(v) => navigateTo(v)" />

      <!-- Main Workspace Area -->
      <div class="flex min-w-0 flex-1 flex-col bg-white">
        <ProfileHeader
          :user="user"
          @open-auth="isAuthOpen = true"
          @logout="logout"
          @reset-demo="resetDemoData"
        />

        <main class="flex-1 overflow-y-auto">
          <HomeWorkspace
            v-if="activeView === 'home'"
            @select-bookmark="handleSelectBookmark"
            @request-create-bookmark="handleRequestCreateBookmark"
            @request-login-required="handleRequestLoginRequired"
          />
          <AllBookmarksView v-else-if="activeView === 'bookmarks'" @select-bookmark="handleSelectBookmark" />
          <CategoriesView v-else />
        </main>
      </div>
    </div>

    <BookmarkCreateModal
      :open="isCreateOpen"
      :target-url="createTargetUrl"
      @update:open="(val) => (isCreateOpen = val)"
    />

    <LoginRequiredModal
      :open="isLoginRequiredOpen"
      @update:open="(val) => (isLoginRequiredOpen = val)"
    />

    <BookmarkDetailDialog
      :open="isDetailOpen"
      :bookmark="selectedBookmark"
      :categories="categories"
      @update:open="(val) => (isDetailOpen = val)"
      @save="handleSaveBookmark"
      @delete="deleteBookmark"
    />

    <AuthDialog
      :open="isAuthOpen"
      @update:open="(val) => (isAuthOpen = val)"
      @login="handleLogin"
    />
  </div>
</template>

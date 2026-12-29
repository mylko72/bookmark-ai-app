<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  AlertCircle,
  ChevronDown,
  ExternalLink,
  Link2,
  Loader2,
  Pencil,
  Pin,
  Plus,
  Search,
  SendHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-vue-next';
import BrandMark from '@/components/BrandMark.vue';
import BookmarkThumbnail from '@/components/BookmarkThumbnail.vue';
import { useBookmarkStore, validateBookmarkUrl } from '@/composables/useBookmarkStore';
import { useAuth } from '@/composables/useAuth';
import type { Bookmark } from '@/types/bookmark';

const emit = defineEmits<{
  (e: 'selectBookmark', bookmark: Bookmark): void;
  (e: 'requestCreateBookmark', url: string): void;
  (e: 'requestLoginRequired'): void;
}>();

const {
  categories,
  inputMode,
  searchQuery,
  isAnalyzing,
  analysisError,
  lastCreatedBookmark,
  categoryCounts,
  favoriteBookmarks,
  homeSearchResults,
  getCategory,
  navigateTo,
  openCategoryBookmarks,
  toggleFavorite,
} = useBookmarkStore();

const { user: authUser } = useAuth();
const urlInput = ref('');

const showAllFavorites = ref(false);
const displayedFavorites = computed(() =>
  showAllFavorites.value ? favoriteBookmarks.value : favoriteBookmarks.value.slice(0, 3)
);

function handleSubmit() {
  if (inputMode.value === 'search') {
    if (searchQuery.value.trim()) {
      navigateTo('bookmarks', 'all');
    }
    return;
  }

  if (isAnalyzing.value) return;
  const check = validateBookmarkUrl(urlInput.value);
  if (!check.valid || !check.normalized) {
    analysisError.value = check.error ?? '올바른 URL 형식을 입력해주세요.';
    return;
  }

  if (!authUser.value) {
    analysisError.value = '';
    emit('requestLoginRequired');
    return;
  }

  analysisError.value = '';
  emit('requestCreateBookmark', check.normalized);
  urlInput.value = '';
}

function handleModeChange(mode: 'search' | 'add') {
  inputMode.value = mode;
  analysisError.value = '';
}

function clearCurrentInput() {
  if (inputMode.value === 'add') {
    urlInput.value = '';
    analysisError.value = '';
  } else {
    searchQuery.value = '';
  }
}
</script>

<template>
  <div class="mx-auto flex w-full max-w-[920px] flex-col items-center px-4 sm:px-6 pt-6 sm:pt-10 pb-24 md:pb-14">
    <!-- Hero Title & Sub-copy -->
    <div class="text-center max-w-xl mx-auto">
      <h1 class="text-[32px] sm:text-[42px] font-bold tracking-tight text-[#111827] leading-tight">
        BookmarkAI
      </h1>
      <p class="mt-3 text-[15px] text-slate-500 leading-relaxed">
        즐겨찾기 할 웹사이트의 주소를 입력하세요.
      </p>
      <p class="text-[15px] sm:text-base font-medium text-slate-800 leading-relaxed">
        AI가 썸네일과 사이트명, 설명을 자동으로 생성합니다.
      </p>
    </div>

    <!-- Mode Tabs ('검색' / 'URL 추가') -->
    <div class="mt-7 flex items-center justify-center gap-2.5" role="tablist" aria-label="입력 모드 선택">
      <button
        type="button"
        role="tab"
        :aria-selected="inputMode === 'search'"
        :class="[
          'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer border',
          inputMode === 'search'
            ? 'border-[#3B66F5] bg-[#F4F7FF] text-[#3B66F5] shadow-xs'
            : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-800',
        ]"
        @click="handleModeChange('search')"
      >
        <Search class="h-3.5 w-3.5" />
        <span>검색</span>
      </button>

      <button
        type="button"
        role="tab"
        :aria-selected="inputMode === 'add'"
        :class="[
          'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer border',
          inputMode === 'add'
            ? 'border-[#3B66F5] bg-[#F4F7FF] text-[#3B66F5] shadow-xs'
            : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-800',
        ]"
        @click="handleModeChange('add')"
      >
        <Sparkles class="h-3.5 w-3.5" />
        <span>URL 추가</span>
      </button>
    </div>

    <!-- Slim Elevated Input Card -->
    <form class="mt-5 w-full max-w-[700px]" @submit.prevent="handleSubmit">
      <div
        :class="[
          'flex items-center gap-3 rounded-[20px] border bg-white pl-4 pr-2.5 py-2.5 transition-all duration-150 shadow-[0_10px_32px_-12px_rgba(15,23,42,0.08)]',
          analysisError
            ? 'border-red-300 ring-4 ring-red-500/10'
            : 'border-slate-200/90 focus-within:border-[#3B66F5] focus-within:ring-4 focus-within:ring-[#3B66F5]/10',
        ]"
      >
        <span class="flex h-8 w-8 items-center justify-center text-slate-400 shrink-0">
          <Link2 v-if="inputMode === 'add'" class="h-[18px] w-[18px]" />
          <Search v-else class="h-[18px] w-[18px]" />
        </span>

        <input
          v-if="inputMode === 'add'"
          v-model="urlInput"
          type="text"
          inputmode="url"
          autocomplete="off"
          :disabled="isAnalyzing"
          placeholder="https://... 북마크할 URL을 붙여넣으세요"
          aria-label="북마크할 URL 입력"
          class="w-full bg-transparent text-sm sm:text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
          @input="analysisError = ''"
        />

        <input
          v-else
          v-model="searchQuery"
          type="text"
          autocomplete="off"
          placeholder="제목, 설명, 도메인 또는 카테고리로 북마크를 검색하세요"
          aria-label="북마크 검색"
          class="w-full bg-transparent text-sm sm:text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />

        <button
          v-if="(inputMode === 'add' && urlInput) || (inputMode === 'search' && searchQuery)"
          type="button"
          aria-label="입력 지우기"
          class="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer shrink-0"
          @click="clearCurrentInput"
        >
          <X class="h-3.5 w-3.5" />
        </button>

        <button
          type="submit"
          :disabled="isAnalyzing"
          :aria-label="inputMode === 'add' ? 'AI로 URL 분석 및 북마크 추가' : '검색 실행'"
          class="flex h-10 w-10 items-center justify-center rounded-full bg-[#1E2433] text-white transition-all duration-150 hover:bg-[#111827] active:scale-95 disabled:opacity-65 cursor-pointer shrink-0"
        >
          <Loader2 v-if="isAnalyzing" class="h-4 w-4 animate-spin" />
          <SendHorizontal v-else class="h-4 w-4" />
        </button>
      </div>

      <!-- Inline Error Message -->
      <div
        v-if="analysisError"
        role="alert"
        class="mt-2.5 flex items-center gap-1.5 px-2 text-xs font-medium text-red-600"
      >
        <AlertCircle class="h-3.5 w-3.5 shrink-0" />
        <span>{{ analysisError }}</span>
      </div>

      <!-- Analyzing Feedback -->
      <div
        v-else-if="isAnalyzing"
        class="mt-2.5 flex items-center justify-center gap-2 text-xs font-medium text-[#3B66F5]"
      >
        <Loader2 class="h-3.5 w-3.5 animate-spin" />
        <span>AI가 웹사이트 썸네일과 제목, 요약을 자동으로 생성하고 있습니다...</span>
      </div>
    </form>

    <!-- Live Search Preview (when in '검색' mode with query) -->
    <section
      v-if="inputMode === 'search' && searchQuery.trim()"
      class="mt-5 w-full max-w-[700px] rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
    >
      <div class="flex items-center justify-between mb-3">
        <span class="text-xs font-semibold text-slate-700">
          검색 결과 <span class="tabular-nums text-[#3B66F5]">{{ homeSearchResults.length }}개</span>
        </span>
        <button
          type="button"
          class="text-xs font-medium text-[#3B66F5] hover:underline cursor-pointer"
          @click="navigateTo('bookmarks', 'all')"
        >
          전체 화면에서 보기
        </button>
      </div>

      <div v-if="homeSearchResults.length > 0" class="divide-y divide-slate-100">
        <a
          v-for="bm in homeSearchResults.slice(0, 5)"
          :key="bm.id"
          :href="bm.url"
          target="_blank"
          rel="noopener noreferrer"
          class="group relative flex w-full items-center gap-3 py-2.5 text-left hover:bg-slate-50/80 rounded-lg px-2 transition-colors cursor-pointer"
        >
          <BrandMark :domain="bm.domain" :accent-hex="bm.accentHex" size="sm" />
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-semibold text-slate-900">{{ bm.title }}</p>
            <p class="truncate text-xs text-slate-500">{{ bm.description }}</p>
          </div>
          <span class="font-mono-tabular text-[11px] text-slate-400 shrink-0">{{ bm.domain }}</span>
          <button
            type="button"
            aria-label="북마크 편집"
            class="ml-2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
            @click.stop.prevent="emit('selectBookmark', bm)"
          >
            <Pencil class="h-3.5 w-3.5" />
          </button>
        </a>
      </div>

      <p v-else class="py-4 text-center text-xs text-slate-500">
        "{{ searchQuery }}"와 일치하는 북마크가 없습니다.
      </p>
    </section>

    <!-- Newly Saved AI Bookmark Result Card -->
    <section
      v-if="lastCreatedBookmark && inputMode === 'add'"
      class="mt-5 w-full max-w-[700px] rounded-2xl border border-indigo-200/80 bg-white p-4 shadow-xs"
    >
      <div class="flex items-center justify-between gap-2 mb-3">
        <div class="flex items-center gap-2">
          <Sparkles class="h-4 w-4 text-[#3B66F5]" />
          <span class="text-xs font-semibold text-slate-900">AI가 새 북마크를 생성해 저장했습니다</span>
        </div>
        <button
          type="button"
          aria-label="알림 닫기"
          class="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          @click="lastCreatedBookmark = null"
        >
          <X class="h-3.5 w-3.5" />
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-4 items-center">
        <BookmarkThumbnail
          :bookmark="lastCreatedBookmark"
          :category-color="getCategory(lastCreatedBookmark.categoryId)?.color"
          compact
        />
        <div class="min-w-0 space-y-2">
          <div class="flex items-start justify-between gap-2">
            <h3 class="text-sm font-semibold text-slate-900 line-clamp-1">
              {{ lastCreatedBookmark.title }}
            </h3>
            <button
              type="button"
              :aria-label="lastCreatedBookmark.isFavorite ? '핀고정 해제' : '핀고정 설정'"
              :class="[
                'shrink-0 rounded-lg p-1.5 transition-colors cursor-pointer',
                lastCreatedBookmark.isFavorite
                  ? 'bg-indigo-50 text-indigo-600'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700',
              ]"
              @click="toggleFavorite(lastCreatedBookmark.id)"
            >
              <Pin class="h-4 w-4 rotate-45" />
            </button>
          </div>
          <p class="text-xs text-slate-600 line-clamp-2 leading-relaxed">
            {{ lastCreatedBookmark.description }}
          </p>
          <div class="flex items-center justify-between pt-1">
            <div class="flex items-center gap-1.5 text-xs text-slate-500">
              <span
                class="h-2 w-2 rounded-full shrink-0"
                :style="{ backgroundColor: getCategory(lastCreatedBookmark.categoryId)?.color ?? '#6366F1' }"
              />
              <span>{{ getCategory(lastCreatedBookmark.categoryId)?.name ?? '기타' }}</span>
              <span aria-hidden="true">·</span>
              <span class="font-mono-tabular truncate">{{ lastCreatedBookmark.domain }}</span>
            </div>

            <div class="flex items-center gap-2 shrink-0">
              <button
                type="button"
                class="text-xs font-medium text-[#3B66F5] hover:underline cursor-pointer"
                @click="emit('selectBookmark', lastCreatedBookmark)"
              >
                편집
              </button>
              <a
                :href="lastCreatedBookmark.url"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <span>열기</span>
                <ExternalLink class="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Favorites Panel ('즐겨찾는 북마크') -->
    <section
      aria-labelledby="favorites-heading"
      class="mt-8 w-full max-w-[700px] rounded-[20px] border border-[#E9EDF5] bg-[#F7F9FC] p-5"
    >
      <div class="flex items-center justify-between mb-3.5">
        <h2 id="favorites-heading" class="text-[15px] font-semibold text-slate-900">
          즐겨찾는 북마크
        </h2>
        <button
          type="button"
          class="text-xs font-medium text-[#3B66F5] hover:text-indigo-700 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          @click="navigateTo('bookmarks', 'all')"
        >
          전체 보기
        </button>
      </div>

      <div v-if="displayedFavorites.length > 0" class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <a
          v-for="bm in displayedFavorites"
          :key="bm.id"
          :href="bm.url"
          target="_blank"
          rel="noopener noreferrer"
          class="group relative flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 text-left transition-all duration-150 hover:border-slate-300 hover:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 cursor-pointer"
        >
          <BrandMark :domain="bm.domain" :accent-hex="bm.accentHex" size="md" />
          <div class="min-w-0 flex-1">
            <p class="truncate text-[13px] font-semibold text-slate-900 group-hover:text-[#3B66F5] transition-colors">
              {{ bm.title }}
            </p>
            <div class="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
              <span
                class="h-2 w-2 rounded-full shrink-0"
                :style="{ backgroundColor: getCategory(bm.categoryId)?.color ?? '#6366F1' }"
              />
              <span class="truncate">{{ getCategory(bm.categoryId)?.name ?? '기타' }}</span>
              <span aria-hidden="true">·</span>
              <span class="truncate text-slate-400">{{ bm.domain }}</span>
            </div>
          </div>
          <button
            type="button"
            aria-label="북마크 편집"
            class="absolute top-2 right-2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
            @click.stop.prevent="emit('selectBookmark', bm)"
          >
            <Pencil class="h-3.5 w-3.5" />
          </button>
        </a>
      </div>

      <div v-if="favoriteBookmarks.length > 3" class="mt-3.5 flex justify-center">
        <button
          type="button"
          class="inline-flex items-center gap-1 text-xs font-medium text-[#3B66F5] hover:text-indigo-700 hover:underline transition-colors cursor-pointer"
          @click="showAllFavorites = !showAllFavorites"
        >
          <span>{{ showAllFavorites ? '접기' : '더보기' }}</span>
          <ChevronDown :class="['h-3.5 w-3.5 transition-transform', showAllFavorites ? 'rotate-180' : '']" />
        </button>
      </div>

      <div
        v-else
        class="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/70 py-6 text-center"
      >
        <p class="text-xs text-slate-500">즐겨찾기로 지정한 북마크가 아직 없습니다.</p>
        <button
          type="button"
          class="mt-2 text-xs font-semibold text-[#3B66F5] hover:underline cursor-pointer"
          @click="navigateTo('bookmarks', 'all')"
        >
          전체 북마크에서 별표 추가하기
        </button>
      </div>
    </section>

    <!-- 10 Category Buttons Grid (5 per row on desktop) -->
    <section aria-label="대분류 카테고리" class="mt-7 w-full max-w-[840px]">
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        <button
          v-for="cat in categories"
          :key="cat.id"
          type="button"
          class="group flex items-center justify-between gap-2 rounded-xl border border-slate-200/85 bg-[#F8FAFC] px-3.5 py-2.5 text-left transition-all duration-150 hover:border-slate-300 hover:bg-white hover:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 cursor-pointer"
          @click="openCategoryBookmarks(cat.id)"
        >
          <span class="flex min-w-0 items-center gap-2">
            <span
              class="h-2.5 w-2.5 rounded-full shrink-0"
              :style="{ backgroundColor: cat.color }"
            />
            <span class="truncate text-[13px] font-medium text-slate-800 group-hover:text-slate-950 whitespace-nowrap">
              {{ cat.name }}
            </span>
          </span>
          <span class="tabular-nums text-xs font-medium text-slate-400 shrink-0 whitespace-nowrap">
            {{ categoryCounts[cat.id] ?? 0 }}개
          </span>
        </button>
      </div>

      <!-- Bottom Centered '+ 카테고리 관리' Button -->
      <div class="mt-6 flex justify-center">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl bg-[#5E697D] px-5 py-2.5 text-xs sm:text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[#4B5568] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500/40 whitespace-nowrap shrink-0 cursor-pointer"
          @click="navigateTo('categories')"
        >
          <Plus class="h-4 w-4" />
          <span>카테고리 관리</span>
        </button>
      </div>
    </section>
  </div>
</template>

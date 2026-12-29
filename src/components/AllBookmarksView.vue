<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  Check,
  Copy,
  ExternalLink,
  LayoutGrid,
  List,
  Pencil,
  Pin,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-vue-next';
import Button from '@/components/ui/button/Button.vue';
import BrandMark from '@/components/BrandMark.vue';
import BookmarkThumbnail from '@/components/BookmarkThumbnail.vue';
import { useBookmarkStore } from '@/composables/useBookmarkStore';
import type { Bookmark, DisplayLayout, SortOrder } from '@/types/bookmark';

const emit = defineEmits<{
  (e: 'selectBookmark', bookmark: Bookmark): void;
}>();

const {
  bookmarks,
  categories,
  selectedCategoryId,
  selectedSubCategoryId,
  searchQuery,
  categoryCounts,
  getCategory,
  getSubCategory,
  navigateTo,
  toggleFavorite,
  deleteBookmark,
} = useBookmarkStore();

const sortOrder = ref<SortOrder>('newest');
const displayLayout = ref<DisplayLayout>('grid');
const copiedId = ref<string | null>(null);

const selectedCategory = computed(() => {
  if (selectedCategoryId.value === 'all') return undefined;
  return getCategory(selectedCategoryId.value);
});

const majorCategoryTotalCount = computed(() => {
  if (!selectedCategory.value) return 0;
  return bookmarks.value.filter((b) => b.categoryId === selectedCategoryId.value).length;
});

const subCategoryCounts = computed(() => {
  const counts: Record<string, number> = {};
  if (!selectedCategory.value) return counts;
  for (const sub of selectedCategory.value.subCategories) {
    counts[sub.id] = 0;
  }
  for (const bm of bookmarks.value) {
    if (bm.categoryId === selectedCategoryId.value && bm.subCategoryId) {
      counts[bm.subCategoryId] = (counts[bm.subCategoryId] ?? 0) + 1;
    }
  }
  return counts;
});

const filteredBookmarks = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  const list = bookmarks.value.filter((bm) => {
    if (selectedCategoryId.value !== 'all' && bm.categoryId !== selectedCategoryId.value) {
      return false;
    }
    if (
      selectedCategoryId.value !== 'all' &&
      selectedSubCategoryId.value !== 'all' &&
      bm.subCategoryId !== selectedSubCategoryId.value
    ) {
      return false;
    }
    if (!q) return true;
    const catName = getCategory(bm.categoryId)?.name.toLowerCase() ?? '';
    return (
      bm.title.toLowerCase().includes(q) ||
      bm.description.toLowerCase().includes(q) ||
      bm.domain.toLowerCase().includes(q) ||
      bm.url.toLowerCase().includes(q) ||
      catName.includes(q)
    );
  });

  if (sortOrder.value === 'favorites') {
    return [...list].sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite));
  }
  if (sortOrder.value === 'rating') {
    return [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  }
  if (sortOrder.value === 'title') {
    return [...list].sort((a, b) => a.title.localeCompare(b.title, 'ko'));
  }
  return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
});

async function copyBookmarkUrl(bm: Bookmark) {
  try {
    await navigator.clipboard.writeText(bm.url);
    copiedId.value = bm.id;
    setTimeout(() => {
      if (copiedId.value === bm.id) copiedId.value = null;
    }, 1500);
  } catch {
    copiedId.value = null;
  }
}

function goAddNew() {
  navigateTo('home');
}
</script>

<template>
  <div class="mx-auto w-full max-w-[1120px] px-4 sm:px-8 pt-4 pb-24 md:pb-12">
    <!-- Top Header Bar -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
      <div>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">전체 북마크</h1>
        <p class="mt-1 text-sm text-slate-500">
          AI가 자동 분류하고 요약한 북마크 <span class="tabular-nums font-semibold text-slate-800">{{ bookmarks.length }}개</span>가 저장되어 있습니다.
        </p>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <div class="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            aria-label="카드 보기"
            :class="[
              'flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer',
              displayLayout === 'grid' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800',
            ]"
            @click="displayLayout = 'grid'"
          >
            <LayoutGrid class="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="리스트 보기"
            :class="[
              'flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer',
              displayLayout === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800',
            ]"
            @click="displayLayout = 'list'"
          >
            <List class="h-4 w-4" />
          </button>
        </div>

        <Button variant="default" size="sm" @click="goAddNew">
          <Plus class="h-4 w-4" />
          <span>새 URL 추가</span>
        </Button>
      </div>
    </div>

    <!-- Search & Sort Toolbar -->
    <div class="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
      <div class="relative flex-1 max-w-md">
        <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="사이트명, 설명, 도메인으로 검색..."
          class="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/20 focus-visible:border-indigo-400"
        />
      </div>

      <div class="flex items-center gap-2">
        <label for="sort-select" class="text-xs font-medium text-slate-500 whitespace-nowrap">정렬</label>
        <select
          id="sort-select"
          v-model="sortOrder"
          class="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/20"
        >
          <option value="newest">최신 저장순</option>
          <option value="favorites">즐겨찾기 우선</option>
          <option value="rating">중요도 높은순</option>
          <option value="title">이름순</option>
        </select>
      </div>
    </div>

    <!-- Interactive Category Filter Tabs -->
    <div class="mt-4 flex flex-wrap items-center gap-2">
      <button
        type="button"
        :class="[
          'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
          selectedCategoryId === 'all'
            ? 'border-[#1E2433] bg-[#1E2433] text-white'
            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900',
        ]"
        @click="selectedCategoryId = 'all'"
      >
        <span>전체</span>
        <span class="tabular-nums opacity-75">{{ bookmarks.length }}</span>
      </button>

      <button
        v-for="cat in categories"
        :key="cat.id"
        type="button"
        :class="[
          'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
          selectedCategoryId === cat.id
            ? 'border-[#3B66F5] bg-[#F4F7FF] text-[#3B66F5]'
            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900',
        ]"
        @click="selectedCategoryId = cat.id"
      >
        <span class="h-2 w-2 rounded-full shrink-0" :style="{ backgroundColor: cat.color }" />
        <span>{{ cat.name }}</span>
        <span class="tabular-nums text-slate-400">{{ categoryCounts[cat.id] ?? 0 }}</span>
      </button>
    </div>

    <!-- Subcategory Sub-bar (Visible when a specific major category is selected) -->
    <div
      v-if="selectedCategory"
      class="mt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-4 py-3"
    >
      <div class="flex items-center gap-2 shrink-0">
        <span class="h-2.5 w-2.5 rounded-full" :style="{ backgroundColor: selectedCategory.color }" />
        <span class="text-xs font-bold text-slate-900">{{ selectedCategory.name }} 소분류</span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          :class="[
            'inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
            selectedSubCategoryId === 'all'
              ? 'bg-[#1E2433] text-white'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200',
          ]"
          @click="selectedSubCategoryId = 'all'"
        >
          <span>전체</span>
          <span class="tabular-nums opacity-75">({{ majorCategoryTotalCount }})</span>
        </button>

        <button
          v-for="sub in selectedCategory.subCategories"
          :key="sub.id"
          type="button"
          :class="[
            'inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
            selectedSubCategoryId === sub.id
              ? 'bg-[#3B66F5] text-white'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200',
          ]"
          @click="selectedSubCategoryId = sub.id"
        >
          <span>{{ sub.name }}</span>
          <span class="tabular-nums opacity-75">({{ subCategoryCounts[sub.id] ?? 0 }})</span>
        </button>
      </div>
    </div>

    <!-- Bookmarks Grid View -->
    <div
      v-if="filteredBookmarks.length > 0 && displayLayout === 'grid'"
      class="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
    >
      <article
        v-for="bm in filteredBookmarks"
        :key="bm.id"
        class="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 transition-all duration-150 hover:border-slate-300 hover:shadow-sm"
      >
        <div>
          <a
            :href="bm.url"
            target="_blank"
            rel="noopener noreferrer"
            class="block group/thumb cursor-pointer"
            aria-label="새 탭에서 사이트 열기"
          >
            <BookmarkThumbnail :bookmark="bm" :category-color="getCategory(bm.categoryId)?.color" compact />
          </a>

          <div class="mt-3.5 flex items-start justify-between gap-2">
            <a
              :href="bm.url"
              target="_blank"
              rel="noopener noreferrer"
              class="text-left text-[15px] font-semibold text-slate-900 hover:text-[#3B66F5] line-clamp-1 cursor-pointer"
            >
              {{ bm.title }}
            </a>

            <button
              type="button"
              :aria-label="bm.isFavorite ? '핀고정 해제' : '핀고정 설정'"
              :class="[
                'shrink-0 rounded-lg p-1.5 transition-colors cursor-pointer',
                bm.isFavorite
                  ? 'bg-indigo-50 text-indigo-600'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700',
              ]"
              @click="toggleFavorite(bm.id)"
            >
              <Pin class="h-4 w-4 rotate-45" />
            </button>
          </div>

          <p class="mt-1.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
            {{ bm.description }}
          </p>
        </div>

        <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <div class="flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
            <span
              class="h-2 w-2 rounded-full shrink-0"
              :style="{ backgroundColor: getCategory(bm.categoryId)?.color ?? '#6366F1' }"
            />
            <span class="truncate font-medium text-slate-700">{{ getCategory(bm.categoryId)?.name ?? '기타' }}</span>
            <template v-if="getSubCategory(bm.categoryId, bm.subCategoryId)">
              <span aria-hidden="true">/</span>
              <span class="truncate text-slate-500">{{ getSubCategory(bm.categoryId, bm.subCategoryId)?.name }}</span>
            </template>
          </div>

          <div class="flex items-center gap-1 shrink-0">
            <div class="flex items-center gap-0.5" :title="`중요도 ${bm.rating ?? 4}점`">
              <Star
                v-for="s in 5"
                :key="s"
                :class="[
                  'h-3.5 w-3.5',
                  s <= (bm.rating ?? 4) ? 'fill-[#F4B740] text-[#F4B740]' : 'text-slate-200',
                ]"
              />
            </div>

            <div class="ml-1 flex items-center gap-1">
              <button
                type="button"
                aria-label="URL 복사"
                class="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                @click="copyBookmarkUrl(bm)"
              >
                <Check v-if="copiedId === bm.id" class="h-3.5 w-3.5 text-emerald-600" />
                <Copy v-else class="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="북마크 편집"
                class="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                @click="emit('selectBookmark', bm)"
              >
                <Pencil class="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="북마크 삭제"
                class="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                @click="deleteBookmark(bm.id)"
              >
                <Trash2 class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </article>
    </div>

    <!-- Bookmarks List View -->
    <div
      v-else-if="filteredBookmarks.length > 0 && displayLayout === 'list'"
      class="mt-6 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white overflow-hidden"
    >
      <div
        v-for="bm in filteredBookmarks"
        :key="bm.id"
        class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50/70 transition-colors"
      >
        <a
          :href="bm.url"
          target="_blank"
          rel="noopener noreferrer"
          class="flex min-w-0 flex-1 items-center gap-3 cursor-pointer"
          aria-label="새 탭에서 사이트 열기"
        >
          <BrandMark :domain="bm.domain" :accent-hex="bm.accentHex" size="md" />
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <p class="truncate text-sm font-semibold text-slate-900">{{ bm.title }}</p>
            </div>
            <p class="mt-0.5 truncate text-xs text-slate-500">{{ bm.description }}</p>
          </div>
        </a>

        <div class="flex items-center justify-between sm:justify-end gap-4 shrink-0">
          <div class="flex items-center gap-1.5 text-xs text-slate-500">
            <span
              class="h-2 w-2 rounded-full"
              :style="{ backgroundColor: getCategory(bm.categoryId)?.color ?? '#6366F1' }"
            />
            <span>{{ getCategory(bm.categoryId)?.name ?? '기타' }}</span>
            <span aria-hidden="true">·</span>
            <span class="font-mono-tabular text-slate-400">{{ bm.domain }}</span>
          </div>

          <div class="flex items-center gap-1">
            <button
              type="button"
              :aria-label="bm.isFavorite ? '핀고정 해제' : '핀고정 설정'"
              :class="[
                'flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer',
                bm.isFavorite
                  ? 'bg-indigo-50 text-indigo-600'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700',
              ]"
              @click="toggleFavorite(bm.id)"
            >
              <Pin class="h-4 w-4 rotate-45" />
            </button>
            <button
              type="button"
              aria-label="북마크 편집"
              class="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              @click="emit('selectBookmark', bm)"
            >
              <Pencil class="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="북마크 삭제"
              class="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
              @click="deleteBookmark(bm.id)"
            >
              <Trash2 class="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-else
      class="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 py-14 px-4 text-center"
    >
      <p class="text-sm font-semibold text-slate-800">표시할 북마크가 없습니다</p>
      <p class="mt-1 text-xs text-slate-500">
        {{ searchQuery ? '검색어를 변경하거나 필터를 초기화해보세요.' : 'URL을 입력해 AI 스마트 북마크를 추가해보세요.' }}
      </p>
      <div class="mt-4 flex items-center gap-2">
        <Button
          v-if="selectedCategoryId !== 'all' || searchQuery"
          variant="outline"
          size="sm"
          @click="
            selectedCategoryId = 'all';
            searchQuery = '';
          "
        >
          필터 초기화
        </Button>
        <Button variant="default" size="sm" @click="goAddNew">
          <Plus class="h-4 w-4" />
          <span>URL 추가하러 가기</span>
        </Button>
      </div>
    </div>
  </div>
</template>

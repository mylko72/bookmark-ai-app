<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
  DialogClose,
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui';
import { ChevronDown, Loader2, Pin, Plus, Sparkles, Star, X } from 'lucide-vue-next';
import BrandMark from '@/components/BrandMark.vue';
import InlineCategoryForm from '@/components/InlineCategoryForm.vue';
import { useBookmarkStore } from '@/composables/useBookmarkStore';
import type { AnalyzeBookmarkResponse } from '@/types/bookmark';

const props = defineProps<{
  open: boolean;
  targetUrl: string;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'saved'): void;
}>();

const {
  categories,
  analyzeUrlDraft,
  saveNewBookmark,
  ensureSubCategory,
  addSubCategory,
} = useBookmarkStore();

const isLoading = ref(false);
const loadError = ref('');
const analyzedDraft = ref<AnalyzeBookmarkResponse | null>(null);

const siteTitle = ref('');
const siteDescription = ref('');
const rating = ref(4);
const hoverRating = ref(0);
const isPinned = ref(false);
const selectedCategoryId = ref('');
const selectedSubCategoryId = ref('');
const isInlineCategoryOpen = ref(false);
const isAddingSubCategory = ref(false);
const newSubCategoryName = ref('');

async function handleAddSubCategory() {
  const clean = newSubCategoryName.value.trim();
  if (!clean) return;
  const created = await addSubCategory(selectedCategoryId.value, clean);
  if (created) {
    selectedSubCategoryId.value = created.id;
    newSubCategoryName.value = '';
    isAddingSubCategory.value = false;
  }
}

const parsedDomain = computed(() => {
  try {
    return new URL(props.targetUrl).hostname.replace(/^www\./, '');
  } catch {
    return props.targetUrl;
  }
});

const currentCategory = computed(
  () => categories.value.find((c) => c.id === selectedCategoryId.value) ?? categories.value[0],
);

const availableSubCategories = computed(() => currentCategory.value?.subCategories ?? []);

async function runAnalysis() {
  if (!props.targetUrl) return;
  isLoading.value = true;
  loadError.value = '';
  isInlineCategoryOpen.value = false;

  const result = await analyzeUrlDraft(props.targetUrl);
  isLoading.value = false;

  if (!result) {
    loadError.value = 'AI 자동 분석에 실패했습니다. 아래 항목을 직접 수정해 저장할 수 있습니다.';
    siteTitle.value = parsedDomain.value;
    siteDescription.value = `${parsedDomain.value} 웹사이트 북마크`;
    rating.value = 4;
    isPinned.value = false;
    const defaultCat = categories.value[0];
    selectedCategoryId.value = defaultCat?.id ?? '';
    selectedSubCategoryId.value = defaultCat?.subCategories[0]?.id ?? '';
    analyzedDraft.value = {
      url: props.targetUrl,
      domain: parsedDomain.value,
      title: siteTitle.value,
      description: siteDescription.value,
      categoryName: defaultCat?.name ?? '개발',
      subCategoryName: defaultCat?.subCategories[0]?.name ?? '일반',
      rating: 4,
      thumbnailCaption: parsedDomain.value,
      accentHex: '#4F46E5',
    };
    return;
  }

  analyzedDraft.value = result;
  siteTitle.value = result.title;
  siteDescription.value = result.description;
  rating.value = result.rating || 4;
  isPinned.value = (result.rating || 4) >= 5;

  const matchedCat =
    categories.value.find((c) => c.name === result.categoryName) ?? categories.value[0];
  selectedCategoryId.value = matchedCat.id;

  const matchedSub =
    matchedCat.subCategories.find((s) => s.name === result.subCategoryName) ??
    ensureSubCategory(matchedCat.id, result.subCategoryName) ??
    matchedCat.subCategories[0];

  selectedSubCategoryId.value = matchedSub?.id ?? '';
}

watch(
  () => [props.open, props.targetUrl] as const,
  ([isOpen, url]) => {
    if (isOpen && url) {
      void runAnalysis();
    }
  },
  { immediate: true },
);

watch(selectedCategoryId, (newCatId) => {
  const cat = categories.value.find((c) => c.id === newCatId);
  if (!cat) return;
  const stillValid = cat.subCategories.some((s) => s.id === selectedSubCategoryId.value);
  if (!stillValid) {
    selectedSubCategoryId.value = cat.subCategories[0]?.id ?? '';
  }
});

function handleInlineCategoryCreated(payload: { type: 'major' | 'minor'; id: string }) {
  if (payload.type === 'major') {
    selectedCategoryId.value = payload.id;
    const cat = categories.value.find((c) => c.id === payload.id);
    selectedSubCategoryId.value = cat?.subCategories[0]?.id ?? '';
  } else {
    selectedSubCategoryId.value = payload.id;
  }
  isInlineCategoryOpen.value = false;
}

function handleSaveBookmark() {
  if (!selectedCategoryId.value && categories.value[0]) {
    selectedCategoryId.value = categories.value[0].id;
  }

  saveNewBookmark({
    url: analyzedDraft.value?.url || props.targetUrl,
    domain: analyzedDraft.value?.domain || parsedDomain.value,
    title: siteTitle.value.trim() || parsedDomain.value,
    description: siteDescription.value.trim() || `${parsedDomain.value} 북마크`,
    categoryId: selectedCategoryId.value,
    subCategoryId: selectedSubCategoryId.value || undefined,
    rating: rating.value,
    isFavorite: isPinned.value,
    thumbnailCaption: analyzedDraft.value?.thumbnailCaption || parsedDomain.value,
    accentHex: analyzedDraft.value?.accentHex || '#4F46E5',
    ogImage: analyzedDraft.value?.ogImage,
  });

  emit('saved');
  emit('update:open', false);
}
</script>

<template>
  <DialogRoot :open="props.open" @update:open="(val) => emit('update:open', val)">
    <DialogPortal>
      <DialogOverlay
        class="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[3px] transition-opacity"
      />
      <DialogContent
        class="fixed left-1/2 top-1/2 z-50 max-h-[92vh] w-[calc(100%-2rem)] max-w-[520px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[24px] border border-slate-200/80 bg-white p-6 sm:p-7 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.2)] focus:outline-none"
      >
        <!-- Modal Header -->
        <div class="flex items-start justify-between gap-4">
          <div class="flex items-center gap-3 min-w-0">
            <BrandMark :domain="parsedDomain" :accent-hex="analyzedDraft?.accentHex" size="md" />
            <div class="min-w-0">
              <DialogTitle class="text-[17px] font-bold tracking-tight text-slate-900">
                북마크 등록
              </DialogTitle>
              <p class="font-mono-tabular truncate text-xs text-slate-500">
                {{ parsedDomain }}
              </p>
            </div>
          </div>

          <DialogClose
            aria-label="닫기"
            class="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer shrink-0"
          >
            <X class="h-4 w-4" />
          </DialogClose>
        </div>

        <!-- Loading State -->
        <div v-if="isLoading" class="mt-6 space-y-5 py-4">
          <div class="flex items-center gap-2.5 rounded-2xl border border-indigo-100 bg-[#F5F7FF] px-4 py-3 text-xs font-medium text-[#3B66F5]">
            <Loader2 class="h-4 w-4 animate-spin shrink-0" />
            <span>AI가 웹사이트를 분석해 사이트명, 설명, 추천 카테고리를 자동으로 채우고 있습니다...</span>
          </div>

          <div class="space-y-4 animate-pulse">
            <div>
              <div class="h-3 w-14 rounded bg-slate-200 mb-2" />
              <div class="h-11 w-full rounded-2xl bg-slate-100" />
            </div>
            <div>
              <div class="h-3 w-10 rounded bg-slate-200 mb-2" />
              <div class="h-24 w-full rounded-2xl bg-slate-100" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div class="h-11 rounded-2xl bg-slate-100" />
              <div class="h-11 rounded-2xl bg-slate-100" />
            </div>
          </div>
        </div>

        <!-- Auto-filled Editable Form -->
        <form v-else class="mt-5 space-y-4" @submit.prevent="handleSaveBookmark">
          <div
            v-if="loadError"
            class="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800"
          >
            {{ loadError }}
          </div>

          <div
            v-else
            class="flex items-center gap-1.5 text-[11px] font-medium text-[#3B66F5]"
          >
            <Sparkles class="h-3.5 w-3.5" />
            <span>AI 자동 분석이 완료되었습니다. 필요 시 내용을 수정하세요.</span>
          </div>

          <!-- 사이트명 -->
          <div>
            <label for="create-site-title" class="mb-1.5 block text-xs font-semibold text-slate-500">
              사이트명
            </label>
            <input
              id="create-site-title"
              v-model="siteTitle"
              type="text"
              placeholder="사이트명을 입력하세요"
              class="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#3B66F5] focus:outline-none focus:ring-2 focus:ring-[#3B66F5]/15"
            />
          </div>

          <!-- 설명 -->
          <div>
            <label for="create-site-desc" class="mb-1.5 block text-xs font-semibold text-slate-500">
              설명
            </label>
            <textarea
              id="create-site-desc"
              v-model="siteDescription"
              rows="3"
              placeholder="사이트 설명을 입력하세요"
              class="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-[#3B66F5] focus:outline-none focus:ring-2 focus:ring-[#3B66F5]/15"
            />
          </div>

          <!-- 핀고정 (즐겨찾는 북마크 노출) -->
          <div class="flex items-center justify-between py-1 border-t border-slate-100 pt-3">
            <div class="flex items-center gap-2">
              <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Pin class="h-3.5 w-3.5 rotate-45" />
              </span>
              <div>
                <span class="text-xs font-bold text-slate-800">핀고정 (즐겨찾기)</span>
                <p class="text-[11px] text-slate-400">메인 화면 '즐겨찾는 북마크'에 고정 노출됩니다.</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              :aria-checked="isPinned"
              :class="[
                'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-500/30',
                isPinned ? 'bg-[#3B66F5]' : 'bg-slate-200',
              ]"
              @click="isPinned = !isPinned"
            >
              <span
                :class="[
                  'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out',
                  isPinned ? 'translate-x-5' : 'translate-x-0',
                ]"
              />
            </button>
          </div>

          <!-- 중요도 / 별점 -->
          <div class="flex items-center justify-between py-1 border-t border-slate-100 pt-3">
            <span class="text-xs font-semibold text-slate-500">중요도 / 별점</span>
            <div class="flex items-center gap-3">
              <div class="flex items-center gap-1" role="radiogroup" aria-label="중요도 별점">
                <button
                  v-for="star in 5"
                  :key="star"
                  type="button"
                  :aria-label="`${star}점`"
                  :aria-checked="rating === star"
                  role="radio"
                  class="rounded-md p-0.5 transition-transform hover:scale-110 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50"
                  @mouseenter="hoverRating = star"
                  @mouseleave="hoverRating = 0"
                  @click="rating = star"
                >
                  <Star
                    :class="[
                      'h-4 w-4 transition-colors',
                      star <= (hoverRating || rating)
                        ? 'fill-[#F4B740] text-[#F4B740]'
                        : 'text-slate-300',
                    ]"
                  />
                </button>
              </div>
              <span class="tabular-nums text-xs font-medium text-slate-500 w-9 text-right">
                {{ rating }} / 5
              </span>
            </div>
          </div>

          <!-- 카테고리 (대분류 / 소분류 + 인라인 확장) -->
          <div class="space-y-2.5 pt-2 border-t border-slate-100">
            <div class="flex items-center justify-between pt-1">
              <span class="text-xs font-bold text-slate-800">카테고리</span>
              <button
                type="button"
                class="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                @click="isInlineCategoryOpen = !isInlineCategoryOpen"
              >
                <X v-if="isInlineCategoryOpen" class="h-3.5 w-3.5" />
                <Plus v-else class="h-3.5 w-3.5" />
                <span>{{ isInlineCategoryOpen ? '닫기' : '새 카테고리' }}</span>
              </button>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="major-category-select" class="mb-1 block text-[11px] font-medium text-slate-400">
                  대분류
                </label>
                <div class="relative">
                  <select
                    id="major-category-select"
                    v-model="selectedCategoryId"
                    class="h-10 w-full appearance-none rounded-full border border-slate-200 bg-white pl-4 pr-9 text-xs sm:text-sm font-medium text-slate-800 focus:border-[#3B66F5] focus:outline-none focus:ring-2 focus:ring-[#3B66F5]/15 cursor-pointer"
                  >
                    <option v-for="cat in categories" :key="cat.id" :value="cat.id">
                      {{ cat.name }}
                    </option>
                  </select>
                  <ChevronDown class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </div>
              </div>

              <div>
                <div class="mb-1 flex items-center justify-between">
                  <label for="minor-category-select" class="block text-[11px] font-medium text-slate-400">
                    소분류
                  </label>
                  <button
                    type="button"
                    class="text-[11px] font-medium text-[#3B66F5] hover:underline cursor-pointer"
                    @click="isAddingSubCategory = !isAddingSubCategory"
                  >
                    {{ isAddingSubCategory ? '취소' : '+ 추가' }}
                  </button>
                </div>

                <div v-if="isAddingSubCategory" class="mb-2 flex items-center gap-1.5">
                  <input
                    v-model="newSubCategoryName"
                    type="text"
                    placeholder="새 소분류 이름"
                    class="h-10 min-w-0 flex-1 rounded-full border border-slate-200 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#3B66F5] focus:outline-none"
                    @keydown.enter.prevent="handleAddSubCategory"
                  />
                  <button
                    type="button"
                    class="h-10 rounded-full bg-[#1E2433] px-3.5 text-xs font-semibold text-white hover:bg-[#111827] shrink-0 cursor-pointer"
                    @click="handleAddSubCategory"
                  >
                    추가
                  </button>
                </div>

                <div class="relative">
                  <select
                    id="minor-category-select"
                    v-model="selectedSubCategoryId"
                    class="h-10 w-full appearance-none rounded-full border border-slate-200 bg-white pl-4 pr-9 text-xs sm:text-sm font-medium text-slate-800 focus:border-[#3B66F5] focus:outline-none focus:ring-2 focus:ring-[#3B66F5]/15 cursor-pointer"
                  >
                    <option
                      v-for="sub in availableSubCategories"
                      :key="sub.id"
                      :value="sub.id"
                    >
                      {{ sub.name }}
                    </option>
                  </select>
                  <ChevronDown class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </div>
              </div>
            </div>

            <!-- Inline Category Expansion Form -->
            <InlineCategoryForm
              v-if="isInlineCategoryOpen"
              :selected-major-category-id="selectedCategoryId"
              @created="handleInlineCategoryCreated"
            />
          </div>

          <!-- Modal Footer Actions -->
          <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              class="h-10 rounded-full border border-slate-200 bg-white px-5 text-xs sm:text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
              @click="emit('update:open', false)"
            >
              취소
            </button>
            <button
              type="submit"
              class="h-10 rounded-full bg-[#3B66F5] px-6 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#2F56DA] cursor-pointer"
            >
              북마크 저장
            </button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

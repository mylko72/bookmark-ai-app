<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { Check, Copy, ExternalLink, Star, Trash2 } from 'lucide-vue-next';
import Dialog from '@/components/ui/dialog/Dialog.vue';
import Button from '@/components/ui/button/Button.vue';
import Input from '@/components/ui/input/Input.vue';
import BookmarkThumbnail from '@/components/BookmarkThumbnail.vue';
import type { Bookmark, Category } from '@/types/bookmark';
import { useBookmarkStore } from '@/composables/useBookmarkStore';

const props = defineProps<{
  open: boolean;
  bookmark: Bookmark | null;
  categories: Category[];
}>();

const { addSubCategory } = useBookmarkStore();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (
    e: 'save',
    payload: {
      id: string;
      title: string;
      description: string;
      categoryId: string;
      subCategoryId?: string;
      rating: number;
      isFavorite: boolean;
    },
  ): void;
  (e: 'delete', id: string): void;
}>();

const editTitle = ref('');
const editDescription = ref('');
const editCategoryId = ref('');
const editSubCategoryId = ref('');
const editRating = ref(4);
const editFavorite = ref(false);
const copied = ref(false);
const isAddingSubCategory = ref(false);
const newSubCategoryName = ref('');

async function handleAddSubCategory() {
  const clean = newSubCategoryName.value.trim();
  if (!clean) return;
  const created = await addSubCategory(editCategoryId.value, clean);
  if (created) {
    editSubCategoryId.value = created.id;
    newSubCategoryName.value = '';
    isAddingSubCategory.value = false;
  }
}

const subCategories = computed(() => {
  return props.categories.find((c) => c.id === editCategoryId.value)?.subCategories ?? [];
});

watch(
  () => props.bookmark,
  (bm) => {
    if (bm) {
      editTitle.value = bm.title;
      editDescription.value = bm.description;
      editCategoryId.value = bm.categoryId;
      editSubCategoryId.value = bm.subCategoryId ?? '';
      editRating.value = bm.rating ?? 4;
      editFavorite.value = bm.isFavorite;
      copied.value = false;
    }
  },
  { immediate: true },
);

watch(editCategoryId, (newId) => {
  const cat = props.categories.find((c) => c.id === newId);
  if (!cat) return;
  if (!cat.subCategories.some((s) => s.id === editSubCategoryId.value)) {
    editSubCategoryId.value = cat.subCategories[0]?.id ?? '';
  }
});

async function copyUrl() {
  if (!props.bookmark) return;
  try {
    await navigator.clipboard.writeText(props.bookmark.url);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 1800);
  } catch {
    copied.value = false;
  }
}

function handleSave() {
  if (!props.bookmark) return;
  emit('save', {
    id: props.bookmark.id,
    title: editTitle.value.trim() || props.bookmark.title,
    description: editDescription.value.trim() || props.bookmark.description,
    categoryId: editCategoryId.value,
    subCategoryId: editSubCategoryId.value || undefined,
    rating: editRating.value,
    isFavorite: editFavorite.value,
  });
  emit('update:open', false);
}

function handleDelete() {
  if (!props.bookmark) return;
  emit('delete', props.bookmark.id);
  emit('update:open', false);
}
</script>

<template>
  <Dialog
    :open="props.open"
    title="북마크 상세 정보"
    description="AI가 생성한 제목, 설명, 카테고리를 자유롭게 수정하거나 바로 방문할 수 있습니다."
    max-width-class="max-w-xl"
    @update:open="(val) => emit('update:open', val)"
  >
    <div v-if="props.bookmark" class="space-y-4">
      <BookmarkThumbnail
        :bookmark="props.bookmark"
        :category-color="props.categories.find((c) => c.id === editCategoryId)?.color"
      />

      <div class="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
        <span class="font-mono-tabular truncate text-xs text-slate-600">
          {{ props.bookmark.url }}
        </span>
        <div class="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            class="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            @click="copyUrl"
          >
            <Check v-if="copied" class="h-3.5 w-3.5 text-emerald-600" />
            <Copy v-else class="h-3.5 w-3.5" />
            <span>{{ copied ? '복사됨' : '복사' }}</span>
          </button>
          <a
            :href="props.bookmark.url"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex h-7 items-center gap-1 rounded-md bg-[#1E2433] px-2.5 text-xs font-medium text-white hover:bg-[#141925]"
          >
            <span>방문</span>
            <ExternalLink class="h-3 w-3" />
          </a>
        </div>
      </div>

      <div class="space-y-3">
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">사이트명</label>
          <Input v-model="editTitle" placeholder="사이트 제목을 입력하세요" />
        </div>

        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">AI 요약 설명</label>
          <textarea
            v-model="editDescription"
            rows="3"
            class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/25 focus-visible:border-indigo-400"
            placeholder="사이트 설명을 입력하세요"
          />
        </div>

        <div class="flex items-center justify-between py-1">
          <span class="text-xs font-semibold text-slate-700">중요도 / 별점</span>
          <div class="flex items-center gap-2.5">
            <div class="flex items-center gap-1">
              <button
                v-for="star in 5"
                :key="star"
                type="button"
                :aria-label="`${star}점`"
                class="p-0.5 cursor-pointer"
                @click="editRating = star"
              >
                <Star
                  :class="[
                    'h-4 w-4 transition-colors',
                    star <= editRating ? 'fill-[#F4B740] text-[#F4B740]' : 'text-slate-300',
                  ]"
                />
              </button>
            </div>
            <span class="tabular-nums text-xs font-medium text-slate-500">{{ editRating }} / 5</span>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">대분류</label>
            <select
              v-model="editCategoryId"
              class="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/25 focus-visible:border-indigo-400"
            >
              <option v-for="cat in props.categories" :key="cat.id" :value="cat.id">
                {{ cat.name }}
              </option>
            </select>
          </div>

          <div>
            <div class="mb-1 flex items-center justify-between">
              <label class="block text-xs font-semibold text-slate-700">소분류</label>
              <button
                type="button"
                class="text-xs font-medium text-[#3B66F5] hover:underline cursor-pointer"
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
                class="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
                @keydown.enter.prevent="handleAddSubCategory"
              />
              <Button type="button" size="sm" @click="handleAddSubCategory">추가</Button>
            </div>

            <select
              v-model="editSubCategoryId"
              class="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/25 focus-visible:border-indigo-400"
            >
              <option v-for="sub in subCategories" :key="sub.id" :value="sub.id">
                {{ sub.name }}
              </option>
            </select>
          </div>
        </div>

        <div>
          <button
            type="button"
            :class="[
              'flex h-10 w-full items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-colors cursor-pointer',
              editFavorite
                ? 'border-amber-300 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
            ]"
            @click="editFavorite = !editFavorite"
          >
            <Star :class="['h-4 w-4', editFavorite ? 'fill-amber-400 text-amber-500' : 'text-slate-400']" />
            <span>{{ editFavorite ? '즐겨찾기 등록됨' : '즐겨찾기에 추가' }}</span>
          </button>
        </div>
      </div>

      <div class="flex items-center justify-between pt-2 border-t border-slate-100">
        <Button variant="ghost" size="sm" class="text-red-600 hover:bg-red-50 hover:text-red-700" @click="handleDelete">
          <Trash2 class="h-4 w-4" />
          <span>삭제</span>
        </Button>

        <div class="flex items-center gap-2">
          <Button variant="outline" size="sm" @click="emit('update:open', false)">취소</Button>
          <Button variant="default" size="sm" @click="handleSave">저장하기</Button>
        </div>
      </div>
    </div>
  </Dialog>
</template>

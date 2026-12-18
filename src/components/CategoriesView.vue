<script setup lang="ts">
import { ref } from 'vue';
import { ArrowRight, Pencil, Plus, Trash2 } from 'lucide-vue-next';
import Button from '@/components/ui/button/Button.vue';
import Input from '@/components/ui/input/Input.vue';
import Dialog from '@/components/ui/dialog/Dialog.vue';
import { CATEGORY_COLOR_PALETTE } from '@/data/initialData';
import { useBookmarkStore } from '@/composables/useBookmarkStore';
import type { Category } from '@/types/bookmark';

const {
  categories,
  categoryCounts,
  openCategoryBookmarks,
  addCategory,
  updateCategory,
  deleteCategory,
} = useBookmarkStore();

const isDialogOpen = ref(false);
const editingCategory = ref<Category | null>(null);
const formName = ref('');
const formDescription = ref('');
const formColor = ref(CATEGORY_COLOR_PALETTE[0]);
const formError = ref('');

function openCreateDialog() {
  editingCategory.value = null;
  formName.value = '';
  formDescription.value = '';
  formColor.value = CATEGORY_COLOR_PALETTE[categories.value.length % CATEGORY_COLOR_PALETTE.length];
  formError.value = '';
  isDialogOpen.value = true;
}

function openEditDialog(cat: Category) {
  editingCategory.value = cat;
  formName.value = cat.name;
  formDescription.value = cat.description;
  formColor.value = cat.color;
  formError.value = '';
  isDialogOpen.value = true;
}

function handleSaveCategory() {
  const cleanName = formName.value.trim();
  if (!cleanName) {
    formError.value = '카테고리 이름을 입력해주세요.';
    return;
  }

  if (editingCategory.value) {
    updateCategory(editingCategory.value.id, {
      name: cleanName,
      description: formDescription.value.trim() || `${cleanName} 관련 북마크`,
      color: formColor.value,
    });
    isDialogOpen.value = false;
    return;
  }

  const created = addCategory(cleanName, formColor.value, formDescription.value);
  if (!created) {
    formError.value = '이미 동일한 이름의 카테고리가 존재합니다.';
    return;
  }
  isDialogOpen.value = false;
}
</script>

<template>
  <div class="mx-auto w-full max-w-[1040px] px-4 sm:px-8 pt-4 pb-24 md:pb-12">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
      <div>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">카테고리 관리</h1>
        <p class="mt-1 text-sm text-slate-500">
          AI 자동 분류에 사용되는 <span class="tabular-nums font-semibold text-slate-800">{{ categories.length }}개</span>의 대분류 카테고리를 관리합니다.
        </p>
      </div>

      <Button variant="default" size="sm" @click="openCreateDialog">
        <Plus class="h-4 w-4" />
        <span>새 카테고리 추가</span>
      </Button>
    </div>

    <div class="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <div
        v-for="cat in categories"
        :key="cat.id"
        class="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 transition-all hover:border-slate-300 hover:shadow-xs"
      >
        <div>
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="h-3 w-3 rounded-full shrink-0" :style="{ backgroundColor: cat.color }" />
              <h2 class="truncate text-base font-semibold text-slate-900">{{ cat.name }}</h2>
            </div>
            <span class="tabular-nums text-xs font-semibold text-slate-500 shrink-0">
              {{ categoryCounts[cat.id] ?? 0 }}개
            </span>
          </div>

          <p class="mt-2 text-xs text-slate-500 leading-relaxed line-clamp-2">
            {{ cat.description }}
          </p>
        </div>

        <div class="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
          <button
            type="button"
            class="inline-flex items-center gap-1 text-xs font-semibold text-[#3B66F5] hover:underline cursor-pointer"
            @click="openCategoryBookmarks(cat.id)"
          >
            <span>북마크 보기</span>
            <ArrowRight class="h-3.5 w-3.5" />
          </button>

          <div class="flex items-center gap-1">
            <button
              type="button"
              aria-label="카테고리 수정"
              class="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              @click="openEditDialog(cat)"
            >
              <Pencil class="h-3.5 w-3.5" />
            </button>
            <button
              v-if="categories.length > 1"
              type="button"
              aria-label="카테고리 삭제"
              class="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
              @click="deleteCategory(cat.id)"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <Dialog
      :open="isDialogOpen"
      :title="editingCategory ? '카테고리 수정' : '새 카테고리 추가'"
      description="카테고리 이름과 구분 색상을 설정하면 AI가 새 북마크를 자동으로 분류합니다."
      max-width-class="max-w-md"
      @update:open="(val) => (isDialogOpen = val)"
    >
      <form class="space-y-4" @submit.prevent="handleSaveCategory">
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">카테고리명</label>
          <Input v-model="formName" placeholder="예: 리서치·논문" />
          <p v-if="formError" class="mt-1 text-xs text-red-600">{{ formError }}</p>
        </div>

        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">설명</label>
          <Input v-model="formDescription" placeholder="이 카테고리에 모을 주제를 간단히 적어주세요" />
        </div>

        <div>
          <label class="mb-2 block text-xs font-semibold text-slate-700">구분 색상</label>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="color in CATEGORY_COLOR_PALETTE"
              :key="color"
              type="button"
              :aria-label="`색상 ${color} 선택`"
              :class="[
                'h-7 w-7 rounded-full transition-transform cursor-pointer',
                formColor === color ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : 'hover:scale-105',
              ]"
              :style="{ backgroundColor: color }"
              @click="formColor = color"
            />
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" @click="isDialogOpen = false">취소</Button>
          <Button type="submit" variant="default" size="sm">
            {{ editingCategory ? '수정 저장' : '추가하기' }}
          </Button>
        </div>
      </form>
    </Dialog>
  </div>
</template>

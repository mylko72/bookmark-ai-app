<script setup lang="ts">
import { ref } from 'vue';
import { INLINE_CATEGORY_COLORS } from '@/data/initialData';
import { useBookmarkStore } from '@/composables/useBookmarkStore';

const props = defineProps<{
  selectedMajorCategoryId: string;
}>();

const emit = defineEmits<{
  (e: 'created', payload: { type: 'major' | 'minor'; id: string }): void;
}>();

const { addCategory, addSubCategory } = useBookmarkStore();

const targetType = ref<'major' | 'minor'>('major');
const categoryName = ref('');
const selectedColor = ref(INLINE_CATEGORY_COLORS[4]);
const errorText = ref('');

function switchType(type: 'major' | 'minor') {
  targetType.value = type;
  errorText.value = '';
}

function handleAdd() {
  const clean = categoryName.value.trim();
  if (!clean) {
    errorText.value = '새 카테고리 이름을 입력해주세요.';
    return;
  }

  if (targetType.value === 'major') {
    const created = addCategory(clean, selectedColor.value);
    if (!created) {
      errorText.value = '이미 존재하는 대분류 카테고리입니다.';
      return;
    }
    categoryName.value = '';
    errorText.value = '';
    emit('created', { type: 'major', id: created.id });
    return;
  }

  const createdSub = addSubCategory(props.selectedMajorCategoryId, clean);
  if (!createdSub) {
    errorText.value = '소분류를 추가할 대분류를 먼저 선택해주세요.';
    return;
  }
  categoryName.value = '';
  errorText.value = '';
  emit('created', { type: 'minor', id: createdSub.id });
}
</script>

<template>
  <div class="rounded-2xl border border-slate-200/80 bg-[#F4F6FB] p-4 space-y-3">
    <!-- Segmented Tabs: [대분류] / [소분류] -->
    <div
      class="inline-flex items-center rounded-full bg-[#E8ECF4] p-0.5"
      role="tablist"
      aria-label="카테고리 유형 선택"
    >
      <button
        type="button"
        role="tab"
        :aria-selected="targetType === 'major'"
        :class="[
          'rounded-full px-3.5 py-1 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
          targetType === 'major'
            ? 'bg-white text-slate-900 shadow-xs'
            : 'text-slate-500 hover:text-slate-800',
        ]"
        @click="switchType('major')"
      >
        대분류
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="targetType === 'minor'"
        :class="[
          'rounded-full px-3.5 py-1 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
          targetType === 'minor'
            ? 'bg-white text-slate-900 shadow-xs'
            : 'text-slate-500 hover:text-slate-800',
        ]"
        @click="switchType('minor')"
      >
        소분류
      </button>
    </div>

    <!-- Input + Add Button -->
    <div class="flex items-center gap-2">
      <input
        v-model="categoryName"
        type="text"
        :placeholder="targetType === 'major' ? '새 카테고리 이름 입력' : '새 소분류 이름 입력'"
        class="h-10 min-w-0 flex-1 rounded-full border border-slate-200/90 bg-white px-4 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        @input="errorText = ''"
        @keydown.enter.prevent="handleAdd"
      />
      <button
        type="button"
        class="h-10 rounded-full bg-[#111827] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap shrink-0 cursor-pointer"
        @click="handleAdd"
      >
        추가
      </button>
    </div>

    <p v-if="errorText" class="text-[11px] font-medium text-red-600 px-1">
      {{ errorText }}
    </p>

    <!-- 8 Preset Circular Color Dots (Visible only for 대분류) -->
    <div v-if="targetType === 'major'" class="flex items-center gap-2.5 pt-0.5 px-0.5">
      <button
        v-for="color in INLINE_CATEGORY_COLORS"
        :key="color"
        type="button"
        :aria-label="`색상 ${color} 선택`"
        :class="[
          'h-5 w-5 rounded-full transition-transform cursor-pointer',
          selectedColor === color
            ? 'ring-2 ring-[#4F46E5] ring-offset-2 ring-offset-[#F4F6FB] scale-110'
            : 'hover:scale-110',
        ]"
        :style="{ backgroundColor: color }"
        @click="selectedColor = color"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import type { Bookmark } from '@/types/bookmark';
import BrandMark from '@/components/BrandMark.vue';

const props = defineProps<{
  bookmark: Bookmark;
  categoryColor?: string;
  compact?: boolean;
}>();

const imgFailed = ref(false);

watch(
  () => props.bookmark.ogImage,
  () => {
    imgFailed.value = false;
  },
);
</script>

<template>
  <div
    :class="[
      'relative overflow-hidden rounded-xl border border-slate-200/80 bg-[#F8FAFC]',
      props.compact ? 'h-32' : 'h-44',
    ]"
  >
    <img
      v-if="props.bookmark.ogImage && !imgFailed"
      :src="props.bookmark.ogImage"
      :alt="props.bookmark.title"
      referrerpolicy="no-referrer"
      class="h-full w-full object-cover"
      @error="imgFailed = true"
    />

    <div
      v-else
      class="flex h-full w-full flex-col justify-between p-4"
      :style="{
        background: `linear-gradient(135deg, #FFFFFF 0%, #F4F6FB 55%, ${props.bookmark.accentHex || props.categoryColor || '#4F46E5'}14 100%)`,
      }"
    >
      <div class="flex items-center justify-between gap-2">
        <BrandMark :domain="props.bookmark.domain" :accent-hex="props.bookmark.accentHex" size="sm" />
        <span class="font-mono-tabular truncate text-[11px] font-medium text-slate-400">
          {{ props.bookmark.domain }}
        </span>
      </div>

      <div class="space-y-1">
        <p
          class="text-[11px] font-semibold uppercase tracking-wider"
          :style="{ color: props.bookmark.accentHex || props.categoryColor || '#4F46E5' }"
        >
          {{ props.bookmark.thumbnailCaption || 'Smart Bookmark' }}
        </p>
        <p class="line-clamp-1 text-sm font-semibold text-slate-800">
          {{ props.bookmark.title }}
        </p>
      </div>
    </div>
  </div>
</template>

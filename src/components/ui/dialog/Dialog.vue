<script setup lang="ts">
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui';
import { X } from 'lucide-vue-next';

const props = defineProps<{
  open: boolean;
  title?: string;
  description?: string;
  maxWidthClass?: string;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();
</script>

<template>
  <DialogRoot :open="props.open" @update:open="(val) => emit('update:open', val)">
    <DialogPortal>
      <DialogOverlay
        class="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[2px] transition-opacity"
      />
      <DialogContent
        :class="[
          'fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl focus:outline-none',
          props.maxWidthClass ?? 'max-w-lg',
        ]"
      >
        <div class="flex items-start justify-between gap-4">
          <div class="space-y-1">
            <DialogTitle v-if="props.title" class="text-lg font-semibold text-slate-900">
              {{ props.title }}
            </DialogTitle>
            <DialogDescription v-if="props.description" class="text-sm text-slate-500">
              {{ props.description }}
            </DialogDescription>
          </div>
          <DialogClose
            aria-label="닫기"
            class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X class="h-4 w-4" />
          </DialogClose>
        </div>

        <div class="mt-4">
          <slot />
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

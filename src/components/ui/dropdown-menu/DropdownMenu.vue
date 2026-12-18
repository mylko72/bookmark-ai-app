<script setup lang="ts">
import {
  DropdownMenuContent,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from 'reka-ui';

const props = withDefaults(
  defineProps<{
    align?: 'start' | 'center' | 'end';
    sideOffset?: number;
  }>(),
  {
    align: 'end',
    sideOffset: 8,
  },
);
</script>

<template>
  <DropdownMenuRoot>
    <DropdownMenuTrigger as-child>
      <slot name="trigger" />
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent
        :align="props.align"
        :side-offset="props.sideOffset"
        class="z-50 min-w-[220px] rounded-xl border border-slate-200 bg-white p-1.5 text-slate-900 shadow-lg focus:outline-none"
      >
        <slot />
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>

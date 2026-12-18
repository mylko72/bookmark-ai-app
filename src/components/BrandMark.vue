<script setup lang="ts">
import { computed, ref } from 'vue';

const props = withDefaults(
  defineProps<{
    domain: string;
    accentHex?: string;
    size?: 'sm' | 'md';
  }>(),
  {
    accentHex: '#4F46E5',
    size: 'md',
  },
);

const faviconFailed = ref(false);

const cleanDomain = computed(() => props.domain.toLowerCase().replace(/^www\./, ''));
const isKnownBrand = computed(
  () =>
    cleanDomain.value === 'github.com' ||
    cleanDomain.value === 'vercel.com' ||
    cleanDomain.value === 'figma.com' ||
    cleanDomain.value === 'linear.app',
);

const faviconUrl = computed(
  () => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanDomain.value)}&sz=64`,
);

const monogram = computed(() => cleanDomain.value.slice(0, 1).toUpperCase() || 'B');
</script>

<template>
  <div
    :class="[
      'flex items-center justify-center rounded-xl bg-[#F2F4F8] border border-slate-200/70 shrink-0 overflow-hidden',
      props.size === 'sm' ? 'h-9 w-9' : 'h-10 w-10',
    ]"
  >
    <!-- GitHub SVG -->
    <svg
      v-if="cleanDomain === 'github.com'"
      viewBox="0 0 24 24"
      class="h-5 w-5 text-[#1E2433]"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>

    <!-- Vercel SVG -->
    <svg
      v-else-if="cleanDomain === 'vercel.com'"
      viewBox="0 0 24 24"
      class="h-4 w-4 text-[#1E2433]"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 3L22 20H2L12 3Z" />
    </svg>

    <!-- Figma SVG -->
    <svg
      v-else-if="cleanDomain === 'figma.com'"
      viewBox="0 0 24 24"
      class="h-5 w-5"
      fill="none"
      aria-hidden="true"
    >
      <path d="M9.5 3H12V8H9.5C8.11929 8 7 6.88071 7 5.5C7 4.11929 8.11929 3 9.5 3Z" fill="#F24E1E" />
      <path d="M12 3H14.5C15.8807 3 17 4.11929 17 5.5C17 6.88071 15.8807 8 14.5 8H12V3Z" fill="#FF7262" />
      <path d="M12 8H14.5C15.8807 8 17 9.11929 17 10.5C17 11.8807 15.8807 13 14.5 13H12V8Z" fill="#1ABCFE" />
      <path d="M9.5 8H12V13H9.5C8.11929 13 7 11.8807 7 10.5C7 9.11929 8.11929 8 9.5 8Z" fill="#A259FF" />
      <path d="M9.5 13H12V15.5C12 16.8807 10.8807 18 9.5 18C8.11929 18 7 16.8807 7 15.5C7 14.1193 8.11929 13 9.5 13Z" fill="#0ACF83" />
    </svg>

    <!-- Linear SVG -->
    <svg
      v-else-if="cleanDomain === 'linear.app'"
      viewBox="0 0 24 24"
      class="h-5 w-5 text-[#1E2433]"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.5" fill="currentColor" />
      <path d="M5.6 10.2L13.8 18.4" stroke="white" stroke-width="1.5" stroke-linecap="round" />
      <path d="M4.8 13.1L10.9 19.2" stroke="white" stroke-width="1.5" stroke-linecap="round" />
      <path d="M7.6 7.6L16.4 16.4" stroke="white" stroke-width="1.5" stroke-linecap="round" />
    </svg>

    <!-- Dynamic favicon with clean monogram fallback -->
    <img
      v-else-if="!isKnownBrand && !faviconFailed"
      :src="faviconUrl"
      :alt="`${cleanDomain} 파비콘`"
      referrerpolicy="no-referrer"
      class="h-5 w-5 rounded-sm object-contain"
      @error="faviconFailed = true"
    />

    <span
      v-else
      class="text-sm font-bold tracking-tight"
      :style="{ color: props.accentHex }"
    >
      {{ monogram }}
    </span>
  </div>
</template>

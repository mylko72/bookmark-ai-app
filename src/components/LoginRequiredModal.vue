<script setup lang="ts">
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui';
import { LogIn, Lock, X } from 'lucide-vue-next';
import Button from '@/components/ui/button/Button.vue';
import { useAuth } from '@/composables/useAuth';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { signInWithGoogle, loading } = useAuth();

async function handleLogin() {
  emit('update:open', false);
  await signInWithGoogle();
}
</script>

<template>
  <DialogRoot :open="props.open" @update:open="(val) => emit('update:open', val)">
    <DialogPortal>
      <DialogOverlay
        class="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[3px] transition-opacity"
      />
      <DialogContent
        class="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-[24px] border border-slate-200/80 bg-white p-6 text-center shadow-[0_24px_60px_-15px_rgba(15,23,42,0.2)] focus:outline-none"
      >
        <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 mb-4">
          <Lock class="h-6 w-6" />
        </div>

        <DialogTitle class="text-lg font-bold tracking-tight text-slate-900">
          로그인 필요
        </DialogTitle>
        <DialogDescription class="mt-2 text-sm text-slate-600 leading-relaxed">
          북마크 등록은 로그인이 필요한 서비스입니다.
        </DialogDescription>

        <div class="mt-6 space-y-2.5">
          <Button
            variant="default"
            size="lg"
            :disabled="loading"
            class="w-full justify-center gap-2 rounded-xl font-semibold bg-[#1E2433] hover:bg-[#141925]"
            @click="handleLogin"
          >
            <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
            <span>Google로 로그인하기</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            class="w-full rounded-xl border-slate-200 text-slate-500 hover:text-slate-800"
            @click="emit('update:open', false)"
          >
            취소
          </Button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

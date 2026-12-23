import { computed, ref, watch } from 'vue';
import { INITIAL_BOOKMARKS, INITIAL_CATEGORIES, INITIAL_USER } from '@/data/initialData';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/composables/useAuth';
import type {
  ActiveView,
  AnalyzeBookmarkResponse,
  Bookmark,
  Category,
  InputMode,
  SubCategory,
  UserProfile,
} from '@/types/bookmark';

const STORAGE_KEYS = {
  bookmarks: 'bookmarkai_v1_bookmarks',
  categories: 'bookmarkai_v1_categories',
  user: 'bookmarkai_v1_user',
};

function loadBookmarksFromStorage(): Bookmark[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.bookmarks);
    if (!raw) return INITIAL_BOOKMARKS;
    const parsed = JSON.parse(raw) as Array<Partial<Bookmark>>;
    return parsed.map((b, idx) => ({
      id: b.id ?? `bm-${idx}`,
      url: b.url ?? 'https://example.com',
      domain: b.domain ?? 'example.com',
      title: b.title ?? '제목 없음',
      description: b.description ?? '',
      categoryId: b.categoryId ?? 'cat-dev',
      subCategoryId: b.subCategoryId,
      rating: typeof b.rating === 'number' && b.rating >= 1 && b.rating <= 5 ? b.rating : 4,
      isFavorite: Boolean(b.isFavorite),
      thumbnailCaption: b.thumbnailCaption ?? 'Smart Bookmark',
      accentHex: b.accentHex ?? '#4F46E5',
      ogImage: b.ogImage,
      createdAt: b.createdAt ?? new Date().toISOString(),
    }));
  } catch {
    return INITIAL_BOOKMARKS;
  }
}

function loadCategoriesFromStorage(): Category[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.categories);
    if (!raw) return INITIAL_CATEGORIES;
    const parsed = JSON.parse(raw) as Array<Partial<Category>>;
    const seenNames = new Set<string>();
    const list: Category[] = [];
    for (let idx = 0; idx < parsed.length; idx++) {
      const c = parsed[idx];
      const name = c.name ?? '기타';
      const key = name.trim().toLowerCase();
      if (!seenNames.has(key)) {
        seenNames.add(key);
        const seedMatch = INITIAL_CATEGORIES.find((ic) => ic.id === c.id || ic.name === name);
        list.push({
          id: c.id ?? `cat-${idx}`,
          name,
          color: c.color ?? '#6366F1',
          description: c.description ?? '',
          subCategories: Array.isArray(c.subCategories)
            ? c.subCategories
            : seedMatch?.subCategories ?? [{ id: `sub-${idx}-1`, name: '일반' }],
          isDefault: c.isDefault,
        });
      }
    }
    return list.length > 0 ? list : INITIAL_CATEGORIES;
  } catch {
    return INITIAL_CATEGORIES;
  }
}

function loadUserFromStorage(): UserProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.user);
    if (!raw) return INITIAL_USER;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return INITIAL_USER;
  }
}

const bookmarks = ref<Bookmark[]>([]);
const categories = ref<Category[]>(loadCategoriesFromStorage());
const user = ref<UserProfile>(loadUserFromStorage());

const activeView = ref<ActiveView>('home');
const selectedCategoryId = ref<string>('all');
const selectedSubCategoryId = ref<string>('all');

watch(selectedCategoryId, () => {
  selectedSubCategoryId.value = 'all';
});

const inputMode = ref<InputMode>('add');
const searchQuery = ref<string>('');
const isAnalyzing = ref<boolean>(false);
const analysisError = ref<string>('');
const isSyncing = ref<boolean>(false);
const syncError = ref<string | null>(null);
const lastCreatedBookmark = ref<Bookmark | null>(null);

const { user: authUser } = useAuth();

// DB Row interfaces
interface DbCategoryRow {
  id: string;
  user_id: string;
  parent_id: string | null;
  name: string;
  color: string;
  description: string;
  is_default: boolean;
  created_at: string;
}

interface DbBookmarkRow {
  id: string;
  user_id: string;
  category_id: string;
  sub_category_id: string | null;
  url: string;
  domain: string;
  title: string;
  description: string;
  rating: number;
  is_favorite: boolean;
  thumbnail_caption: string;
  accent_hex: string;
  og_image: string | null;
  created_at: string;
}

function assembleCategoriesFromRows(rows: DbCategoryRow[]): Category[] {
  const majorRowsRaw = rows.filter((r) => !r.parent_id);
  const minorRows = rows.filter((r) => r.parent_id);

  const seenNames = new Set<string>();
  const majorRows: DbCategoryRow[] = [];
  for (const m of majorRowsRaw) {
    const key = (m.name || '').trim().toLowerCase();
    if (!seenNames.has(key)) {
      seenNames.add(key);
      majorRows.push(m);
    }
  }

  return majorRows.map((m) => {
    const subsRaw = minorRows.filter((sub) => sub.parent_id === m.id);
    const seenSubNames = new Set<string>();
    const subs: SubCategory[] = [];
    for (const sub of subsRaw) {
      const subKey = (sub.name || '').trim().toLowerCase();
      if (!seenSubNames.has(subKey)) {
        seenSubNames.add(subKey);
        subs.push({
          id: sub.id,
          name: sub.name,
        });
      }
    }

    return {
      id: m.id,
      name: m.name,
      color: m.color || '#6366F1',
      description: m.description || '',
      subCategories: subs.length > 0 ? subs : [{ id: `sub-${m.id}-1`, name: '일반' }],
      isDefault: m.is_default,
    };
  });
}

function mapDbBookmarkToClient(b: DbBookmarkRow): Bookmark {
  return {
    id: b.id,
    url: b.url,
    domain: b.domain,
    title: b.title,
    description: b.description || '',
    categoryId: b.category_id,
    subCategoryId: b.sub_category_id || undefined,
    rating: typeof b.rating === 'number' && b.rating >= 1 && b.rating <= 5 ? b.rating : 4,
    isFavorite: Boolean(b.is_favorite),
    thumbnailCaption: b.thumbnail_caption || b.domain,
    accentHex: b.accent_hex || '#4F46E5',
    ogImage: b.og_image || undefined,
    createdAt: b.created_at || new Date().toISOString(),
  };
}

async function seedUserCategoriesToDb(userId: string): Promise<DbCategoryRow[]> {
  if (!supabase) return [];
  const rowsToInsert: Array<Omit<DbCategoryRow, 'created_at'>> = [];

  for (const ic of INITIAL_CATEGORIES) {
    const majorId = crypto.randomUUID();
    rowsToInsert.push({
      id: majorId,
      user_id: userId,
      parent_id: null,
      name: ic.name,
      color: ic.color,
      description: ic.description,
      is_default: Boolean(ic.isDefault),
    });

    for (const sub of ic.subCategories) {
      rowsToInsert.push({
        id: crypto.randomUUID(),
        user_id: userId,
        parent_id: majorId,
        name: sub.name,
        color: ic.color,
        description: '',
        is_default: false,
      });
    }
  }

  const { data, error } = await supabase
    .from('categories')
    .insert(rowsToInsert)
    .select();

  if (error || !data) {
    console.error('Failed to seed categories:', error);
    return [];
  }

  return data as DbCategoryRow[];
}

function getUserBookmarksStorageKey(userId: string) {
  return `bookmarkai_user_bookmarks_${userId}`;
}

function getUserCategoriesStorageKey(userId: string) {
  return `bookmarkai_user_categories_${userId}`;
}

let lastSyncedUserId: string | null = null;

async function fetchSupabaseData(userId: string) {
  if (!supabase) return;
  if (lastSyncedUserId === userId && categories.value.length > 0) return;
  isSyncing.value = true;
  syncError.value = null;

  try {
    const [catRes, bmRes] = await Promise.all([
      supabase.from('categories').select('*').eq('user_id', userId),
      supabase.from('bookmarks').select('*').eq('user_id', userId),
    ]);

    let catRows = (catRes.data ?? []) as DbCategoryRow[];
    let bmRows = (bmRes.data ?? []) as DbBookmarkRow[];

    if (catRows.length === 0 && supabase && userId) {
      catRows = await seedUserCategoriesToDb(userId);
    }

    if (catRows.length > 0) {
      categories.value = assembleCategoriesFromRows(catRows);
      localStorage.setItem(getUserCategoriesStorageKey(userId), JSON.stringify(categories.value));
    }

    if (bmRows.length > 0) {
      bookmarks.value = bmRows.map(mapDbBookmarkToClient);
      localStorage.setItem(getUserBookmarksStorageKey(userId), JSON.stringify(bookmarks.value));
    }

    lastSyncedUserId = userId;
  } catch (err: unknown) {
    syncError.value = err instanceof Error ? err.message : '동기화 중 오류가 발생했습니다.';
    // Fallback to local user cache on error
    const localBmRaw = localStorage.getItem(getUserBookmarksStorageKey(userId));
    if (localBmRaw) {
      try { bookmarks.value = JSON.parse(localBmRaw); } catch {}
    }
    const localCatRaw = localStorage.getItem(getUserCategoriesStorageKey(userId));
    if (localCatRaw) {
      try { categories.value = JSON.parse(localCatRaw); } catch {}
    }
  } finally {
    isSyncing.value = false;
  }
}

watch(
  authUser,
  (newAuth) => {
    if (newAuth) {
      void fetchSupabaseData(newAuth.id);
    } else {
      lastSyncedUserId = null;
      bookmarks.value = [];
      categories.value = loadCategoriesFromStorage();
    }
  },
  { immediate: true },
);

// Local storage persistence: user-scoped when logged in, global when logged out
watch(
  bookmarks,
  (val) => {
    if (authUser.value) {
      try {
        localStorage.setItem(getUserBookmarksStorageKey(authUser.value.id), JSON.stringify(val));
      } catch {}
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(val));
    } catch {
      // ignore
    }
  },
  { deep: true },
);

watch(
  categories,
  (val) => {
    if (authUser.value) {
      try {
        localStorage.setItem(getUserCategoriesStorageKey(authUser.value.id), JSON.stringify(val));
      } catch {}
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(val));
    } catch {
      // ignore
    }
  },
  { deep: true },
);

export function validateBookmarkUrl(raw: string): { valid: boolean; normalized?: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: '북마크할 웹사이트 URL을 입력해주세요.' };
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, error: 'http:// 또는 https:// 주소만 등록할 수 있습니다.' };
    }
    if (!parsed.hostname.includes('.') || parsed.hostname.startsWith('.') || parsed.hostname.endsWith('.')) {
      return { valid: false, error: '올바른 도메인 주소를 입력해주세요 (예: https://linear.app).' };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return { valid: false, error: '올바른 URL 형식을 입력해주세요 (예: https://linear.app).' };
  }
}

export function useBookmarkStore() {
  const categoryMap = computed(() => {
    const map = new Map<string, Category>();
    for (const cat of categories.value) {
      map.set(cat.id, cat);
    }
    return map;
  });

  const categoryCounts = computed(() => {
    const counts: Record<string, number> = {};
    for (const cat of categories.value) {
      counts[cat.id] = 0;
    }
    for (const bm of bookmarks.value) {
      counts[bm.categoryId] = (counts[bm.categoryId] ?? 0) + 1;
    }
    return counts;
  });

  const favoriteBookmarks = computed(() => {
    return bookmarks.value.filter((b) => b.isFavorite);
  });

  const homeSearchResults = computed(() => {
    const q = searchQuery.value.trim().toLowerCase();
    if (!q) return [];
    return bookmarks.value.filter((b) => {
      const cat = categoryMap.value.get(b.categoryId);
      const catName = cat?.name.toLowerCase() ?? '';
      const subName = cat?.subCategories.find((s) => s.id === b.subCategoryId)?.name.toLowerCase() ?? '';
      return (
        b.title.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.domain.toLowerCase().includes(q) ||
        b.url.toLowerCase().includes(q) ||
        catName.includes(q) ||
        subName.includes(q)
      );
    });
  });

  function getCategory(categoryId: string): Category | undefined {
    return categoryMap.value.get(categoryId);
  }

  function getSubCategory(categoryId: string, subCategoryId?: string): SubCategory | undefined {
    if (!subCategoryId) return undefined;
    return categoryMap.value.get(categoryId)?.subCategories.find((s) => s.id === subCategoryId);
  }

  function navigateTo(view: ActiveView, categoryId?: string) {
    activeView.value = view;
    if (categoryId !== undefined) {
      selectedCategoryId.value = categoryId;
      selectedSubCategoryId.value = 'all';
    }
  }

  function openCategoryBookmarks(categoryId: string) {
    selectedCategoryId.value = categoryId;
    selectedSubCategoryId.value = 'all';
    activeView.value = 'bookmarks';
  }

  async function analyzeUrlDraft(normalizedUrl: string): Promise<AnalyzeBookmarkResponse | null> {
    analysisError.value = '';
    isAnalyzing.value = true;
    try {
      const response = await fetch('/api/bookmarks/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: normalizedUrl,
          categories: categories.value.map((c) => ({
            name: c.name,
            subCategories: c.subCategories.map((s) => s.name),
          })),
        }),
      });

      const payload = (await response.json()) as AnalyzeBookmarkResponse & { error?: string };
      if (!response.ok) {
        analysisError.value = payload.error ?? `AI 분석 실패 (HTTP ${response.status})`;
        return null;
      }

      return payload;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '서버와 통신할 수 없습니다.';
      analysisError.value = `AI 분석 실패: ${msg}`;
      return null;
    } finally {
      isAnalyzing.value = false;
    }
  }

  async function saveNewBookmark(draft: {
    url: string;
    domain: string;
    title: string;
    description: string;
    categoryId: string;
    subCategoryId?: string;
    rating: number;
    isFavorite?: boolean;
    thumbnailCaption: string;
    accentHex: string;
    ogImage?: string;
  }): Promise<Bookmark> {
    const userId = authUser.value?.id;

    // 1. Verify categoryId exists in categories.value; if not, seed or fallback to first category
    let validCatId = draft.categoryId;
    let targetCat = categories.value.find((c) => c.id === validCatId);

    if (!targetCat) {
      if (categories.value.length === 0 && supabase && userId) {
        const seededRows = await seedUserCategoriesToDb(userId);
        categories.value = assembleCategoriesFromRows(seededRows);
      }
      targetCat = categories.value[0];
      validCatId = targetCat?.id || crypto.randomUUID();
    }

    // 2. Verify subCategoryId belongs to targetCat; if not, fallback to first subcategory or null
    let validSubId: string | undefined = undefined;
    if (draft.subCategoryId && targetCat) {
      const foundSub = targetCat.subCategories.find((s) => s.id === draft.subCategoryId);
      if (foundSub) {
        validSubId = foundSub.id;
      }
    }
    if (!validSubId && targetCat && targetCat.subCategories.length > 0) {
      validSubId = targetCat.subCategories[0].id;
    }

    const newId = crypto.randomUUID();

    const created: Bookmark = {
      id: newId,
      url: draft.url,
      domain: draft.domain,
      title: draft.title.trim() || draft.domain,
      description: draft.description.trim() || `${draft.domain} 스마트 북마크`,
      categoryId: validCatId,
      subCategoryId: validSubId,
      rating: draft.rating,
      isFavorite: draft.isFavorite ?? (draft.rating >= 5),
      thumbnailCaption: draft.thumbnailCaption || draft.domain,
      accentHex: draft.accentHex || '#4F46E5',
      ogImage: draft.ogImage,
      createdAt: new Date().toISOString(),
    };

    bookmarks.value.unshift(created);
    lastCreatedBookmark.value = created;

    if (supabase && userId) {
      const payload = {
        id: newId,
        user_id: userId,
        category_id: validCatId,
        sub_category_id: validSubId || null,
        url: draft.url,
        domain: draft.domain,
        title: created.title,
        description: created.description,
        rating: created.rating,
        is_favorite: created.isFavorite,
        thumbnail_caption: created.thumbnailCaption,
        accent_hex: created.accentHex,
        og_image: created.ogImage || null,
      };

      const { error } = await supabase.from('bookmarks').insert(payload);
      if (error) {
        console.error('Failed to insert bookmark to Supabase:', error);
        syncError.value = `북마크 저장 실패 [${error.code || 'ERR'}]: ${error.message} ${error.details || ''}`;
      }
    }

    return created;
  }

  async function toggleFavorite(id: string) {
    const target = bookmarks.value.find((b) => b.id === id);
    if (!target) return;
    target.isFavorite = !target.isFavorite;

    const userId = authUser.value?.id;
    if (supabase && userId) {
      const { error } = await supabase
        .from('bookmarks')
        .update({ is_favorite: target.isFavorite })
        .eq('id', id)
        .eq('user_id', userId);

      if (error) {
        console.error('Failed to update favorite in Supabase:', error);
        syncError.value = `즐겨찾기 수정 실패 [${error.code || 'ERR'}]: ${error.message}`;
        target.isFavorite = !target.isFavorite; // revert on fail
      }
    }
  }

  async function updateBookmark(
    id: string,
    patch: Partial<
      Pick<Bookmark, 'title' | 'description' | 'categoryId' | 'subCategoryId' | 'rating' | 'isFavorite'>
    >,
  ) {
    const idx = bookmarks.value.findIndex((b) => b.id === id);
    if (idx === -1) return;

    const oldBookmark = { ...bookmarks.value[idx] };
    const updated = { ...oldBookmark, ...patch };
    bookmarks.value[idx] = updated;

    const userId = authUser.value?.id;
    if (supabase && userId) {
      const dbPatch: Record<string, unknown> = {};
      if (patch.title !== undefined) dbPatch.title = patch.title;
      if (patch.description !== undefined) dbPatch.description = patch.description;
      if (patch.categoryId !== undefined) dbPatch.category_id = patch.categoryId;
      if (patch.subCategoryId !== undefined) dbPatch.sub_category_id = patch.subCategoryId || null;
      if (patch.rating !== undefined) dbPatch.rating = patch.rating;
      if (patch.isFavorite !== undefined) dbPatch.is_favorite = patch.isFavorite;

      const { error } = await supabase
        .from('bookmarks')
        .update(dbPatch)
        .eq('id', id)
        .eq('user_id', userId);

      if (error) {
        console.error('Failed to update bookmark in Supabase:', error);
        syncError.value = `북마크 수정 실패 [${error.code || 'ERR'}]: ${error.message}`;
        bookmarks.value[idx] = oldBookmark; // revert
      }
    }
  }

  async function deleteBookmark(id: string) {
    const backup = bookmarks.value.find((b) => b.id === id);
    bookmarks.value = bookmarks.value.filter((b) => b.id !== id);
    if (lastCreatedBookmark.value?.id === id) {
      lastCreatedBookmark.value = null;
    }

    const userId = authUser.value?.id;
    if (supabase && userId) {
      const { error } = await supabase
        .from('bookmarks')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);

      if (error) {
        console.error('Failed to delete bookmark from Supabase:', error);
        syncError.value = `북마크 삭제 실패 [${error.code || 'ERR'}]: ${error.message}`;
        if (backup) bookmarks.value.push(backup); // revert
      }
    }
  }

  async function addCategory(name: string, color: string, description = ''): Promise<Category | null> {
    const clean = name.trim();
    if (!clean) return null;
    if (categories.value.some((c) => c.name.toLowerCase() === clean.toLowerCase())) {
      return null;
    }

    const userId = authUser.value?.id;
    const catId = crypto.randomUUID();
    const defaultSubId = crypto.randomUUID();

    const created: Category = {
      id: catId,
      name: clean,
      color,
      description: description.trim() || `${clean} 관련 스마트 북마크`,
      subCategories: [{ id: defaultSubId, name: '일반' }],
      isDefault: false,
    };
    categories.value.push(created);

    if (supabase && userId) {
      const { error } = await supabase.from('categories').insert([
        {
          id: catId,
          user_id: userId,
          parent_id: null,
          name: clean,
          color,
          description: created.description,
          is_default: false,
        },
        {
          id: defaultSubId,
          user_id: userId,
          parent_id: catId,
          name: '일반',
          color,
          description: '',
          is_default: false,
        },
      ]);

      if (error) {
        console.error('Failed to add category to Supabase:', error);
        syncError.value = `카테고리 추가 실패 [${error.code || 'ERR'}]: ${error.message} ${error.details || ''}`;
      }
    }

    return created;
  }

  async function addSubCategory(categoryId: string, name: string): Promise<SubCategory | null> {
    const clean = name.trim();
    if (!clean) return null;
    const cat = categories.value.find((c) => c.id === categoryId);
    if (!cat) return null;
    const existing = cat.subCategories.find((s) => s.name.toLowerCase() === clean.toLowerCase());
    if (existing) return existing;

    const userId = authUser.value?.id;
    const subId = crypto.randomUUID();
    const created: SubCategory = {
      id: subId,
      name: clean,
    };
    cat.subCategories.push(created);

    if (supabase && userId) {
      const { error } = await supabase.from('categories').insert({
        id: subId,
        user_id: userId,
        parent_id: categoryId,
        name: clean,
        color: cat.color,
        description: '',
        is_default: false,
      });

      if (error) {
        console.error('Failed to add subcategory to Supabase:', error);
        syncError.value = `소분류 추가 실패 [${error.code || 'ERR'}]: ${error.message}`;
      }
    }

    return created;
  }

  function ensureSubCategory(categoryId: string, subCategoryName: string): SubCategory | undefined {
    const clean = subCategoryName.trim();
    if (!clean) return undefined;
    const cat = categories.value.find((c) => c.id === categoryId);
    if (!cat) return undefined;
    const found = cat.subCategories.find((s) => s.name.toLowerCase() === clean.toLowerCase());
    if (found) return found;

    // synchronous fallback creation
    const subId = crypto.randomUUID();
    const created: SubCategory = { id: subId, name: clean };
    cat.subCategories.push(created);

    const userId = authUser.value?.id;
    if (supabase && userId) {
      void supabase.from('categories').insert({
        id: subId,
        user_id: userId,
        parent_id: categoryId,
        name: clean,
        color: cat.color,
        description: '',
        is_default: false,
      }).then(({ error }) => {
        if (error) {
          console.error('Failed to ensure subcategory in Supabase:', error);
          syncError.value = `소분류 생성 실패 [${error.code || 'ERR'}]: ${error.message}`;
        }
      });
    }

    return created;
  }

  async function updateCategory(id: string, patch: Partial<Pick<Category, 'name' | 'color' | 'description'>>) {
    const idx = categories.value.findIndex((c) => c.id === id);
    if (idx === -1) return;

    const oldCat = { ...categories.value[idx] };
    categories.value[idx] = { ...oldCat, ...patch };

    const userId = authUser.value?.id;
    if (supabase && userId) {
      const dbPatch: Record<string, unknown> = {};
      if (patch.name !== undefined) dbPatch.name = patch.name;
      if (patch.color !== undefined) dbPatch.color = patch.color;
      if (patch.description !== undefined) dbPatch.description = patch.description;

      const { error } = await supabase
        .from('categories')
        .update(dbPatch)
        .eq('id', id)
        .eq('user_id', userId);

      if (error) {
        console.error('Failed to update category in Supabase:', error);
        syncError.value = `카테고리 수정 실패 [${error.code || 'ERR'}]: ${error.message}`;
        categories.value[idx] = oldCat; // revert
      }
    }
  }

  async function deleteCategory(id: string): Promise<boolean> {
    if (categories.value.length <= 1) return false;
    const fallback = categories.value.find((c) => c.id !== id);
    if (!fallback) return false;

    const userId = authUser.value?.id;

    if (supabase && userId) {
      // Update affected bookmarks in DB first
      const bmRes = await supabase
        .from('bookmarks')
        .update({
          category_id: fallback.id,
          sub_category_id: fallback.subCategories[0]?.id || null,
        })
        .eq('category_id', id)
        .eq('user_id', userId);

      if (bmRes.error) {
        console.error('Failed to reassign bookmarks on category delete:', bmRes.error);
        syncError.value = `카테고리 삭제 전 북마크 이동 실패: ${bmRes.error.message}`;
        return false;
      }

      // Delete subcategories and category from DB
      const catRes = await supabase
        .from('categories')
        .delete()
        .or(`id.eq.${id},parent_id.eq.${id}`)
        .eq('user_id', userId);

      if (catRes.error) {
        console.error('Failed to delete category from Supabase:', catRes.error);
        syncError.value = `카테고리 삭제 실패 [${catRes.error.code || 'ERR'}]: ${catRes.error.message}`;
        return false;
      }
    }

    // Reassign bookmarks locally and filter categories
    bookmarks.value = bookmarks.value.map((bm) =>
      bm.categoryId === id
        ? { ...bm, categoryId: fallback.id, subCategoryId: fallback.subCategories[0]?.id }
        : bm,
    );
    categories.value = categories.value.filter((c) => c.id !== id);
    if (selectedCategoryId.value === id) {
      selectedCategoryId.value = 'all';
    }

    return true;
  }

  function loginWithProvider(provider: 'google' | 'github', customName?: string, customEmail?: string) {
    const fallbackName = customName?.trim() || (provider === 'google' ? '김민준' : 'Minjun Dev');
    user.value = {
      name: fallbackName,
      initial: fallbackName.slice(0, 1),
      email:
        customEmail?.trim() ||
        (provider === 'google' ? 'minjun.kim@bookmarkai.kr' : 'minjun@github.com'),
      provider,
      isLoggedIn: true,
    };
  }

  function logout() {
    user.value = {
      name: '게스트',
      initial: '게',
      email: '',
      provider: 'guest',
      isLoggedIn: false,
    };
  }

  function resetDemoData() {
    bookmarks.value = [...INITIAL_BOOKMARKS];
    categories.value = INITIAL_CATEGORIES.map((c) => ({
      ...c,
      subCategories: [...c.subCategories],
    }));
    user.value = { ...INITIAL_USER };
    lastCreatedBookmark.value = null;
    selectedCategoryId.value = 'all';
  }

  async function importBookmarksJson(file: File): Promise<{ total: number; added: number; skipped: number } | null> {
    const userId = authUser.value?.id;
    if (!supabase || !userId) {
      syncError.value = '로그인 후 백업 JSON을 가져올 수 있습니다.';
      return null;
    }

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);

      let importedBookmarks: Array<any> = [];
      let importedCategories: Array<any> = [];

      if (Array.isArray(parsed)) {
        const hasCategories = parsed.some((item) => item && (Array.isArray(item.subCategories) || Array.isArray(item.sub_categories)));
        const hasBookmarks = parsed.some((item) => item && (item.url || item.link || item.domain || item.title));
        if (hasCategories && !hasBookmarks) {
          importedCategories = parsed;
        } else {
          importedBookmarks = parsed;
        }
      } else if (parsed && typeof parsed === 'object') {
        for (const key of Object.keys(parsed)) {
          const val = parsed[key];
          if (Array.isArray(val) && val.length > 0) {
            const lowerKey = key.toLowerCase();
            if (lowerKey.includes('cat') || lowerKey.includes('카테고리')) {
              importedCategories.push(...val);
            } else if (lowerKey.includes('bm') || lowerKey.includes('bookmark') || lowerKey.includes('북마크') || lowerKey.includes('items') || lowerKey.includes('data')) {
              importedBookmarks.push(...val);
            } else {
              if (val.some((item: any) => item && (Array.isArray(item.subCategories) || Array.isArray(item.sub_categories)))) {
                importedCategories.push(...val);
              } else if (val.some((item: any) => item && (item.url || item.link || item.domain || item.title))) {
                importedBookmarks.push(...val);
              } else {
                // If unsure, treat as bookmarks if it has objects with titles/ids
                importedBookmarks.push(...val);
              }
            }
          }
        }

        if (parsed.bookmarks) importedBookmarks.push(...parsed.bookmarks);
        if (parsed.categories) importedCategories.push(...parsed.categories);
        if (parsed.bookmarkai_v1_bookmarks) importedBookmarks.push(...parsed.bookmarkai_v1_bookmarks);
        if (parsed.bookmarkai_v1_categories) importedCategories.push(...parsed.bookmarkai_v1_categories);
      }

      if (importedBookmarks.length === 0 && importedCategories.length === 0) {
        syncError.value = '가져올 북마크 또는 카테고리 데이터가 없습니다. (유효하지 않은 JSON 구조)';
        return null;
      }

      isSyncing.value = true;
      syncError.value = null;

      const { data: dbCatRows, error: catFetchErr } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', userId);

      if (catFetchErr) {
        throw new Error(`카테고리 조회 실패: ${catFetchErr.message}`);
      }

      let currentDbCats = (dbCatRows || []) as DbCategoryRow[];
      if (currentDbCats.length === 0) {
        currentDbCats = await seedUserCategoriesToDb(userId);
      }

      const majorCatMap = new Map<string, string>();
      const subCatMap = new Map<string, Map<string, string>>();

      function indexDbCategories(rows: DbCategoryRow[]) {
        majorCatMap.clear();
        subCatMap.clear();
        const majors = rows.filter((r) => !r.parent_id);
        const minors = rows.filter((r) => r.parent_id);

        for (const m of majors) {
          const mNameKey = (m.name || '').trim().toLowerCase();
          majorCatMap.set(mNameKey, m.id);
          const subMap = new Map<string, string>();
          const subs = minors.filter((sub) => sub.parent_id === m.id);
          for (const s of subs) {
            subMap.set((s.name || '').trim().toLowerCase(), s.id);
          }
          subCatMap.set(m.id, subMap);
        }
      }

      indexDbCategories(currentDbCats);

      const oldCatIdToNewUuid = new Map<string, string>();
      const oldSubIdToNewUuid = new Map<string, string>();
      const oldCatIdToCategoryObj = new Map<string, any>();

      for (const ic of importedCategories) {
        if (!ic) continue;
        const catName = (ic.name || '기타').trim();
        const catNameKey = catName.toLowerCase();
        if (ic.id) {
          oldCatIdToCategoryObj.set(ic.id, ic);
        }

        let majorUuid = majorCatMap.get(catNameKey);
        if (!majorUuid) {
          majorUuid = crypto.randomUUID();
          const color = ic.color || '#6366F1';
          const desc = ic.description || '';
          const { error: insCatErr } = await supabase.from('categories').insert({
            id: majorUuid,
            user_id: userId,
            parent_id: null,
            name: catName,
            color,
            description: desc,
            is_default: Boolean(ic.isDefault),
          });
          if (insCatErr) {
            console.error('Failed to insert category during import:', insCatErr);
            continue;
          }
          majorCatMap.set(catNameKey, majorUuid);
          subCatMap.set(majorUuid, new Map());
        }

        if (ic.id) {
          oldCatIdToNewUuid.set(ic.id, majorUuid);
        }

        const subList = Array.isArray(ic.subCategories) ? ic.subCategories : [{ name: '일반' }];
        const subMapForCat = subCatMap.get(majorUuid)!;

        for (const sub of subList) {
          const subName = (sub.name || '일반').trim();
          const subKey = subName.toLowerCase();
          let subUuid = subMapForCat.get(subKey);

          if (!subUuid) {
            subUuid = crypto.randomUUID();
            const { error: insSubErr } = await supabase.from('categories').insert({
              id: subUuid,
              user_id: userId,
              parent_id: majorUuid,
              name: subName,
              color: ic.color || '#6366F1',
              description: '',
              is_default: false,
            });
            if (!insSubErr) {
              subMapForCat.set(subKey, subUuid);
            }
          }

          if (sub && sub.id) {
            oldSubIdToNewUuid.set(sub.id, subUuid);
          }
        }
      }

      const { data: refreshedCatRows } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', userId);
      if (refreshedCatRows) {
        currentDbCats = refreshedCatRows as DbCategoryRow[];
        indexDbCategories(currentDbCats);
      }

      const defaultMajorUuid = currentDbCats.find((r) => !r.parent_id)?.id || crypto.randomUUID();

      const { data: existingBmRows, error: bmFetchErr } = await supabase
        .from('bookmarks')
        .select('url')
        .eq('user_id', userId);

      if (bmFetchErr) {
        throw new Error(`기존 북마크 조회 실패: ${bmFetchErr.message}`);
      }

      const existingUrls = new Set((existingBmRows || []).map((b: any) => (b.url || '').trim().toLowerCase()));

      let addedCount = 0;
      let skippedCount = 0;
      const newBookmarkRowsToInsert: any[] = [];

      for (const bm of importedBookmarks) {
        if (!bm || typeof bm !== 'object') {
          skippedCount++;
          continue;
        }
        const rawUrl = bm.url || bm.link || bm.href || bm.uri || '';
        let urlStr = typeof rawUrl === 'string' ? rawUrl.trim() : '';
        if (!urlStr && bm.domain) {
          urlStr = `https://${String(bm.domain).trim()}`;
        }
        if (!urlStr) {
          skippedCount++;
          continue;
        }
        const urlKey = urlStr.toLowerCase();
        if (existingUrls.has(urlKey)) {
          skippedCount++;
          continue;
        }

        let targetMajorUuid = defaultMajorUuid;
        let targetSubUuid: string | null = null;

        const oldCatId = bm.categoryId;
        if (oldCatId && oldCatIdToNewUuid.has(oldCatId)) {
          targetMajorUuid = oldCatIdToNewUuid.get(oldCatId)!;
        } else if (oldCatId && oldCatIdToCategoryObj.has(oldCatId)) {
          const ic = oldCatIdToCategoryObj.get(oldCatId);
          const mapped = majorCatMap.get((ic.name || '').trim().toLowerCase());
          if (mapped) targetMajorUuid = mapped;
        } else {
          const rawCatIdOrName = oldCatId || bm.categoryName || '';
          const matchingCat = currentDbCats.find(
            (c) => !c.parent_id && (c.id === rawCatIdOrName || c.name.toLowerCase() === String(rawCatIdOrName).toLowerCase())
          );
          if (matchingCat) {
            targetMajorUuid = matchingCat.id;
          }
        }

        const subMap = subCatMap.get(targetMajorUuid);
        const oldSubId = bm.subCategoryId;
        if (oldSubId && oldSubIdToNewUuid.has(oldSubId)) {
          targetSubUuid = oldSubIdToNewUuid.get(oldSubId)!;
        } else if (oldCatId && oldCatIdToCategoryObj.has(oldCatId) && subMap) {
          const ic = oldCatIdToCategoryObj.get(oldCatId);
          if (Array.isArray(ic.subCategories)) {
            const foundSub = ic.subCategories.find((s: any) => s.id === oldSubId);
            if (foundSub) {
              const subUuid = subMap.get((foundSub.name || '').trim().toLowerCase());
              if (subUuid) targetSubUuid = subUuid;
            }
          }
        } else if (subMap && oldSubId) {
          const matchingSub = Array.from(subMap.entries()).find(
            ([nameKey, idVal]) => idVal === oldSubId || nameKey === String(oldSubId).toLowerCase()
          );
          if (matchingSub) {
            targetSubUuid = matchingSub[1];
          }
        }
        if (!targetSubUuid && subMap && subMap.size > 0) {
          targetSubUuid = subMap.values().next().value || null;
        }

        let domain = 'example.com';
        try {
          domain = new URL(urlStr).hostname;
        } catch {
          domain = bm.domain || 'example.com';
        }

        const newId = crypto.randomUUID();
        const title = (bm.title || domain).trim();
        const description = (bm.description || '').trim();
        const rating = typeof bm.rating === 'number' && bm.rating >= 1 && bm.rating <= 5 ? bm.rating : 4;
        const isFavorite = Boolean(bm.isFavorite);
        const thumbnailCaption = bm.thumbnailCaption || domain;
        const accentHex = bm.accentHex || '#4F46E5';
        const ogImage = bm.ogImage || null;
        const createdAt = bm.createdAt || new Date().toISOString();

        newBookmarkRowsToInsert.push({
          id: newId,
          user_id: userId,
          category_id: targetMajorUuid,
          sub_category_id: targetSubUuid,
          url: urlStr,
          domain,
          title,
          description,
          rating,
          is_favorite: isFavorite,
          thumbnail_caption: thumbnailCaption,
          accent_hex: accentHex,
          og_image: ogImage,
          created_at: createdAt,
        });

        existingUrls.add(urlKey);
        addedCount++;
      }

      if (newBookmarkRowsToInsert.length > 0) {
        for (let i = 0; i < newBookmarkRowsToInsert.length; i += 50) {
          const batch = newBookmarkRowsToInsert.slice(i, i + 50);
          const { error: insBmErr } = await supabase.from('bookmarks').insert(batch);
          if (insBmErr) {
            console.error('Failed to batch insert bookmarks:', insBmErr);
            throw new Error(`북마크 일괄 저장 중 오류 발생: ${insBmErr.message}`);
          }
        }
      }

      await fetchSupabaseData(userId);

      const total = importedBookmarks.length;
      syncError.value = `[성공] 총 ${total}건 중 ${addedCount}건 추가 (중복 ${skippedCount}건 제외)`;
      return { total, added: addedCount, skipped: skippedCount };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '알 수 없는 오류';
      syncError.value = `백업 가져오기 실패: ${msg}`;
      return null;
    } finally {
      isSyncing.value = false;
    }
  }

  return {
    bookmarks,
    categories,
    user,
    activeView,
    selectedCategoryId,
    selectedSubCategoryId,
    inputMode,
    searchQuery,
    isAnalyzing,
    analysisError,
    isSyncing,
    syncError,
    lastCreatedBookmark,
    categoryCounts,
    favoriteBookmarks,
    homeSearchResults,
    getCategory,
    getSubCategory,
    navigateTo,
    openCategoryBookmarks,
    analyzeUrlDraft,
    saveNewBookmark,
    toggleFavorite,
    updateBookmark,
    deleteBookmark,
    addCategory,
    addSubCategory,
    ensureSubCategory,
    updateCategory,
    deleteCategory,
    loginWithProvider,
    logout,
    resetDemoData,
    importBookmarksJson,
  };
}

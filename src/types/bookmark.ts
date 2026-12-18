export type ActiveView = 'home' | 'bookmarks' | 'categories';
export type InputMode = 'add' | 'search';
export type SortOrder = 'newest' | 'favorites' | 'title' | 'rating';
export type DisplayLayout = 'grid' | 'list';

export interface SubCategory {
  id: string;
  name: string;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  description: string;
  subCategories: SubCategory[];
  isDefault?: boolean;
}

export interface Bookmark {
  id: string;
  url: string;
  domain: string;
  title: string;
  description: string;
  categoryId: string;
  subCategoryId?: string;
  rating: number;
  isFavorite: boolean;
  thumbnailCaption: string;
  accentHex: string;
  ogImage?: string;
  createdAt: string;
}

export interface UserProfile {
  name: string;
  initial: string;
  email: string;
  provider: 'google' | 'github' | 'guest';
  isLoggedIn: boolean;
}

export interface AnalyzeBookmarkResponse {
  url: string;
  domain: string;
  title: string;
  description: string;
  categoryName: string;
  subCategoryName: string;
  rating: number;
  thumbnailCaption: string;
  accentHex: string;
  ogImage?: string;
}

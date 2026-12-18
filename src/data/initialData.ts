import type { Bookmark, Category, UserProfile } from '@/types/bookmark';

export const CATEGORY_COLOR_PALETTE = [
  '#6366F1',
  '#8B5CF6',
  '#10B981',
  '#F97316',
  '#06B6D4',
  '#F59E0B',
  '#EC4899',
  '#22C55E',
  '#64748B',
  '#F43F5E',
];

// 8 preset circular color dots matching the InlineCategoryForm design
export const INLINE_CATEGORY_COLORS = [
  '#8AB4F8',
  '#81C995',
  '#F6C453',
  '#F28B9B',
  '#635BFF',
  '#7DD3E8',
  '#F4A261',
  '#94A3B8',
];

export const INITIAL_CATEGORIES: Category[] = [
  {
    id: 'cat-dev',
    name: '개발',
    color: '#6366F1',
    description: '웹 개발, 오픈소스, 클라우드 인프라 및 API 문서',
    subCategories: [
      { id: 'sub-dev-1', name: '코드 호스팅' },
      { id: 'sub-dev-2', name: '프론트엔드' },
      { id: 'sub-dev-3', name: '클라우드·인프라' },
    ],
    isDefault: true,
  },
  {
    id: 'cat-design',
    name: '디자인',
    color: '#8B5CF6',
    description: 'UI/UX 디자인 시스템, 프로토타이핑 및 타이포그래피',
    subCategories: [
      { id: 'sub-design-1', name: 'UI/UX 시스템' },
      { id: 'sub-design-2', name: '프로토타이핑' },
      { id: 'sub-design-3', name: '아이콘·에셋' },
    ],
    isDefault: true,
  },
  {
    id: 'cat-ai',
    name: 'AI·생산성',
    color: '#10B981',
    description: '생성형 AI 도구, 자동화 워크플로우 및 생산성 앱',
    subCategories: [
      { id: 'sub-ai-1', name: '워크플로우' },
      { id: 'sub-ai-2', name: '생성형 AI' },
      { id: 'sub-ai-3', name: '문서·노트' },
    ],
    isDefault: true,
  },
  {
    id: 'cat-business',
    name: '비즈니스·마케팅',
    color: '#F97316',
    description: '그로스 마케팅, 스타트업 인사이트 및 SaaS 전략',
    subCategories: [
      { id: 'sub-biz-1', name: '그로스·분석' },
      { id: 'sub-biz-2', name: 'SaaS 전략' },
      { id: 'sub-biz-3', name: '브랜딩' },
    ],
    isDefault: true,
  },
  {
    id: 'cat-pm',
    name: '기획·PM',
    color: '#06B6D4',
    description: '프로덕트 로드맵, 사용자 리서치 및 서비스 기획',
    subCategories: [
      { id: 'sub-pm-1', name: '이슈·로드맵' },
      { id: 'sub-pm-2', name: 'UX 리서치' },
      { id: 'sub-pm-3', name: '데이터 지표' },
    ],
    isDefault: true,
  },
  {
    id: 'cat-learning',
    name: '학습·어학',
    color: '#F59E0B',
    description: '온라인 강의, 아티클 아카이브 및 외국어 학습',
    subCategories: [
      { id: 'sub-learn-1', name: '강의·튜토리얼' },
      { id: 'sub-learn-2', name: '기술 아티클' },
      { id: 'sub-learn-3', name: '어학·번역' },
    ],
    isDefault: true,
  },
  {
    id: 'cat-career',
    name: '커리어·자기계발',
    color: '#EC4899',
    description: '이직 준비, 포트폴리오 및 커리어 성장 기록',
    subCategories: [
      { id: 'sub-career-1', name: '포트폴리오' },
      { id: 'sub-career-2', name: '채용·네트워킹' },
    ],
    isDefault: true,
  },
  {
    id: 'cat-finance',
    name: '재테크·경제',
    color: '#22C55E',
    description: '글로벌 경제 동향, 투자 리서치 및 자산 관리',
    subCategories: [
      { id: 'sub-fin-1', name: '시장 리포트' },
      { id: 'sub-fin-2', name: '자산 관리' },
    ],
    isDefault: true,
  },
  {
    id: 'cat-life',
    name: '라이프·쇼핑',
    color: '#64748B',
    description: '데스크 셋업, 위시리스트 및 라이프스타일 큐레이션',
    subCategories: [
      { id: 'sub-life-1', name: '데스크 셋업' },
      { id: 'sub-life-2', name: '위시리스트' },
    ],
    isDefault: true,
  },
  {
    id: 'cat-entertainment',
    name: '엔터테인먼트',
    color: '#F43F5E',
    description: '미디어, 음악, 영상 및 취미 아카이브',
    subCategories: [
      { id: 'sub-ent-1', name: '영상·스트리밍' },
      { id: 'sub-ent-2', name: '음악·취미' },
    ],
    isDefault: true,
  },
];

export const INITIAL_BOOKMARKS: Bookmark[] = [
  {
    id: 'bm-github',
    url: 'https://github.com',
    domain: 'github.com',
    title: 'GitHub — AI 코드 호스팅',
    description: '전 세계 개발자가 코드를 호스팅하고 Copilot과 함께 협업하는 소프트웨어 개발 플랫폼입니다.',
    categoryId: 'cat-dev',
    subCategoryId: 'sub-dev-1',
    rating: 5,
    isFavorite: true,
    thumbnailCaption: 'Developer Platform',
    accentHex: '#1E2433',
    createdAt: '2026-12-17T09:30:00.000Z',
  },
  {
    id: 'bm-vercel',
    url: 'https://vercel.com',
    domain: 'vercel.com',
    title: 'Vercel — 프론트엔드 클라우드',
    description: '웹 애플리케이션을 즉시 빌드하고 글로벌 엣지 네트워크로 배포하는 프론트엔드 클라우드입니다.',
    categoryId: 'cat-dev',
    subCategoryId: 'sub-dev-3',
    rating: 5,
    isFavorite: true,
    thumbnailCaption: 'Frontend Cloud',
    accentHex: '#334155',
    createdAt: '2026-12-17T09:15:00.000Z',
  },
  {
    id: 'bm-figma',
    url: 'https://figma.com',
    domain: 'figma.com',
    title: 'Figma — UI/UX 디자인 시스템',
    description: '브라우저에서 실시간으로 인터페이스 디자인, 프로토타입, 디자인 시스템을 구축하는 협업 툴입니다.',
    categoryId: 'cat-design',
    subCategoryId: 'sub-design-1',
    rating: 5,
    isFavorite: true,
    thumbnailCaption: 'Collaborative Design',
    accentHex: '#8B5CF6',
    createdAt: '2026-12-17T09:00:00.000Z',
  },
];

export const INITIAL_USER: UserProfile = {
  name: '김민준',
  initial: '민',
  email: 'minjun.kim@bookmarkai.kr',
  provider: 'google',
  isLoggedIn: true,
};

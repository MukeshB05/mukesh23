import type { BlogBlock, BlogBlockType, BlogPost } from '../types';

export const BLOG_LIMITS = {
  titleMin: 1,
  titleMax: 160,
  dateMax: 40,
  excerptMax: 400,
  urlMax: 500,
  altMax: 160,
  blockTextMax: 3000,
  blocksMax: 40,
  postsQueryLimit: 30
} as const;

export const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
export const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;

export const SITE_MEDIA_PATHS: Array<{ label: string; path: string }> = [
  { label: 'Hero Slide 1', path: '/images/slider/slide1.png' },
  { label: 'Hero Slide 2', path: '/images/slider/slide2.jpg' },
  { label: 'Hero Slide 3', path: '/images/slider/slide3.jpg' },
  { label: 'Profile Photo', path: '/assets/aistudio/mukeshbimage_9ab10caf.jpg' },
  { label: 'Dreamly5', path: '/create/dreamly5image.jpg' },
  { label: 'Dreamly7', path: '/create/dreamly7image.jpg' },
  { label: 'Mukesh Music 4u', path: '/create/MukeshMusic4uimage.jpg' },
  { label: 'Dreamly Cube', path: '/create/dreamlycubeimage.jpg' },
  { label: 'KK Xstream LIVE', path: '/create/kkxstreamlivetvimage.jpg' },
  { label: 'Super Mario Bros', path: '/create/supermariobrosimage.png' },
  { label: 'Logo GIF', path: '/assets/aistudio/Mukesh_ghost_style_1ce595af.gif' }
];

export function sanitizeMediaUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.length > BLOG_LIMITS.urlMax) return '';
  // Reject protocol-relative URLs and path traversal
  if (trimmed.startsWith('//') || trimmed.includes('..')) return '';
  if (trimmed.startsWith('/')) {
    return /^\/[^/\s].*$/.test(trimmed) ? trimmed : '';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function isValidMediaUrlInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  return sanitizeMediaUrl(trimmed) !== '';
}

export function sanitizeHexColor(raw: string, fallback: string): string {
  const trimmed = raw.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

export function normalizeDateLabel(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed) return trimmed.slice(0, BLOG_LIMITS.dateMax);
  const now = new Date();
  return now.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

export function createBlockId(): string {
  return `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createPostId(): string {
  return `post_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createEmptyBlock(type: BlogBlockType): BlogBlock {
  return {
    id: createBlockId(),
    type,
    text: type === 'heading' ? 'New Section Heading' : type === 'paragraph' ? '' : '',
    url: '',
    alt: '',
    level: type === 'heading' ? 2 : undefined,
    color: '',
    bgColor: ''
  };
}

export function sanitizeBlocks(blocks: BlogBlock[]): BlogBlock[] {
  return blocks.slice(0, BLOG_LIMITS.blocksMax).map((block) => ({
    id: VALID_ID_RE.test(block.id) ? block.id : createBlockId(),
    type:
      block.type === 'heading' || block.type === 'paragraph' || block.type === 'image'
        ? block.type
        : 'paragraph',
    text: (block.text ?? '').slice(0, BLOG_LIMITS.blockTextMax),
    url: block.type === 'image' ? sanitizeMediaUrl(block.url ?? '') : '',
    alt: (block.alt ?? '').slice(0, BLOG_LIMITS.altMax),
    level: block.type === 'heading' ? (block.level === 3 ? 3 : 2) : 2,
    color: block.color && HEX_COLOR_RE.test(block.color.trim()) ? block.color.trim() : '',
    bgColor: block.bgColor && HEX_COLOR_RE.test(block.bgColor.trim()) ? block.bgColor.trim() : ''
  }));
}

export interface BlogDraftInput {
  title: string;
  dateLabel: string;
  excerpt: string;
  coverImage: string;
  coverAlt: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  published: boolean;
  blocks: BlogBlock[];
}

export function validateBlogDraft(draft: BlogDraftInput): { error?: string } {
  const title = draft.title.trim();
  if (!title) return { error: 'Please enter a blog post title.' };
  if (title.length > BLOG_LIMITS.titleMax) {
    return { error: `Title must be ${BLOG_LIMITS.titleMax} characters or less.` };
  }
  if (!isValidMediaUrlInput(draft.coverImage)) {
    return {
      error: 'Cover image must be a valid https:// URL or a local file path starting with / (no "..").'
    };
  }
  for (let i = 0; i < draft.blocks.length; i++) {
    const block = draft.blocks[i];
    if (block.type === 'image' && block.url && !isValidMediaUrlInput(block.url)) {
      return {
        error: `Image block #${i + 1} must use a valid https:// URL or local file path starting with /.`
      };
    }
  }
  return {};
}

export function createEmptyDraft(): BlogDraftInput {
  return {
    title: '',
    dateLabel: normalizeDateLabel(''),
    excerpt: '',
    coverImage: '',
    coverAlt: '',
    accentColor: '#c70039',
    backgroundColor: '#16161a',
    textColor: '#f5f5f5',
    published: true,
    blocks: [createEmptyBlock('heading'), createEmptyBlock('paragraph')]
  };
}

export function postToDraft(post: BlogPost): BlogDraftInput {
  return {
    title: post.title,
    dateLabel: post.dateLabel,
    excerpt: post.excerpt,
    coverImage: post.coverImage,
    coverAlt: post.coverAlt,
    accentColor: post.accentColor,
    backgroundColor: post.backgroundColor,
    textColor: post.textColor,
    published: post.published,
    blocks: post.blocks.map((b) => ({ ...b }))
  };
}

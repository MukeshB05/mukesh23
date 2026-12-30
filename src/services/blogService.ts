import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import { ADMIN_EMAIL, auth, db, handleFirestoreError, OperationType } from '../firebase';
import type { BlogPost } from '../types';
import {
  BLOG_LIMITS,
  type BlogDraftInput,
  createPostId,
  normalizeDateLabel,
  sanitizeBlocks,
  sanitizeHexColor,
  sanitizeMediaUrl
} from '../utils/blogValidation';

const POSTS_COLLECTION = 'blogPosts';

function mapDocToPost(id: string, data: Record<string, unknown>): BlogPost {
  const rawBlocks = Array.isArray(data.blocks) ? data.blocks : [];
  return {
    id,
    title: typeof data.title === 'string' ? data.title : 'Untitled Post',
    dateLabel: typeof data.dateLabel === 'string' ? data.dateLabel : '',
    excerpt: typeof data.excerpt === 'string' ? data.excerpt : '',
    coverImage: typeof data.coverImage === 'string' ? sanitizeMediaUrl(data.coverImage) : '',
    coverAlt: typeof data.coverAlt === 'string' ? data.coverAlt : '',
    accentColor:
      typeof data.accentColor === 'string'
        ? sanitizeHexColor(data.accentColor, '#c70039')
        : '#c70039',
    backgroundColor:
      typeof data.backgroundColor === 'string'
        ? sanitizeHexColor(data.backgroundColor, '#16161a')
        : '#16161a',
    textColor:
      typeof data.textColor === 'string'
        ? sanitizeHexColor(data.textColor, '#f5f5f5')
        : '#f5f5f5',
    published: data.published === true,
    blocks: sanitizeBlocks(rawBlocks as BlogPost['blocks']),
    authorId: typeof data.authorId === 'string' ? data.authorId : ''
  };
}

export async function checkIsAdminUser(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;
  if (user.emailVerified && user.email === ADMIN_EMAIL) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchPublishedBlogPosts(): Promise<BlogPost[]> {
  try {
    const q = query(
      collection(db, POSTS_COLLECTION),
      where('published', '==', true),
      limit(BLOG_LIMITS.postsQueryLimit)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((item) => mapDocToPost(item.id, item.data() as Record<string, unknown>))
      .reverse();
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, POSTS_COLLECTION);
  }
}

export async function fetchAllBlogPostsForAdmin(): Promise<BlogPost[]> {
  try {
    const q = query(
      collection(db, POSTS_COLLECTION),
      limit(BLOG_LIMITS.postsQueryLimit)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((item) => mapDocToPost(item.id, item.data() as Record<string, unknown>))
      .reverse();
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, POSTS_COLLECTION);
  }
}

export async function createBlogPost(draft: BlogDraftInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('You must be signed in as admin to create blog posts.');
  }

  const postId = createPostId();
  const payload = {
    title: draft.title.trim().slice(0, BLOG_LIMITS.titleMax),
    dateLabel: normalizeDateLabel(draft.dateLabel),
    excerpt: draft.excerpt.trim().slice(0, BLOG_LIMITS.excerptMax),
    coverImage: sanitizeMediaUrl(draft.coverImage),
    coverAlt: draft.coverAlt.trim().slice(0, BLOG_LIMITS.altMax),
    accentColor: sanitizeHexColor(draft.accentColor, '#c70039'),
    backgroundColor: sanitizeHexColor(draft.backgroundColor, '#16161a'),
    textColor: sanitizeHexColor(draft.textColor, '#f5f5f5'),
    published: draft.published,
    blocks: sanitizeBlocks(draft.blocks),
    authorId: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  try {
    await setDoc(doc(db, POSTS_COLLECTION, postId), payload);
    return postId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${POSTS_COLLECTION}/${postId}`);
  }
}

export async function updateBlogPost(postId: string, draft: BlogDraftInput): Promise<void> {
  const payload = {
    title: draft.title.trim().slice(0, BLOG_LIMITS.titleMax),
    dateLabel: normalizeDateLabel(draft.dateLabel),
    excerpt: draft.excerpt.trim().slice(0, BLOG_LIMITS.excerptMax),
    coverImage: sanitizeMediaUrl(draft.coverImage),
    coverAlt: draft.coverAlt.trim().slice(0, BLOG_LIMITS.altMax),
    accentColor: sanitizeHexColor(draft.accentColor, '#c70039'),
    backgroundColor: sanitizeHexColor(draft.backgroundColor, '#16161a'),
    textColor: sanitizeHexColor(draft.textColor, '#f5f5f5'),
    published: draft.published,
    blocks: sanitizeBlocks(draft.blocks),
    updatedAt: serverTimestamp()
  };

  try {
    await updateDoc(doc(db, POSTS_COLLECTION, postId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${POSTS_COLLECTION}/${postId}`);
  }
}

export async function deleteBlogPost(postId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, POSTS_COLLECTION, postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${POSTS_COLLECTION}/${postId}`);
  }
}

import {
  type FormEvent,
  useCallback,
  useEffect,
  useState
} from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User
} from 'firebase/auth';
import { ADMIN_EMAIL, auth } from '../firebase';
import {
  checkIsAdminUser,
  createBlogPost,
  deleteBlogPost,
  fetchAllBlogPostsForAdmin,
  updateBlogPost
} from '../services/blogService';
import type { BlogBlock, BlogBlockType, BlogPost } from '../types';
import {
  BLOG_LIMITS,
  type BlogDraftInput,
  createEmptyBlock,
  createEmptyDraft,
  postToDraft,
  sanitizeMediaUrl,
  SITE_MEDIA_PATHS,
  validateBlogDraft
} from '../utils/blogValidation';
import { BlogPostRenderer } from './BlogPostRenderer';

interface BlogAdminModalProps {
  open: boolean;
  onClose: () => void;
  onPostsChanged: () => void;
}

type EditorView = 'edit' | 'preview';

function getFriendlyAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not enabled yet in Firebase Console (Authentication → Sign-in method → Email/Password). You can use "Sign in with Google" below in the meantime.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Invalid username/email or password. Please check your credentials and try again.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter the full admin email address (e.g. name@gmail.com) as your username.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many sign-in attempts. Please wait a minute and try again.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in popup was closed before completing.';
  }
  return err instanceof Error ? err.message : 'Unable to sign in right now.';
}

export function BlogAdminModal({ open, onClose, onPostsChanged }: BlogAdminModalProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [authError, setAuthError] = useState('');

  // Posts & Editor state
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<BlogDraftInput>(() => createEmptyDraft());
  const [editorView, setEditorView] = useState<EditorView>('edit');
  const [showEditor, setShowEditor] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [panelMsg, setPanelMsg] = useState('');
  const [panelErr, setPanelErr] = useState('');

  const loadAdminPosts = useCallback(async () => {
    setLoadingPosts(true);
    setPanelErr('');
    try {
      const list = await fetchAllBlogPostsForAdmin();
      setPosts(list);
    } catch {
      setPanelErr('Unable to load blog posts. Please confirm your admin access and try again.');
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError('');
      setAuthMessage('');
      if (nextUser) {
        const allowed = await checkIsAdminUser();
        setIsAdmin(allowed);
        setAuthReady(true);
        if (allowed) {
          void loadAdminPosts();
        }
      } else {
        setIsAdmin(false);
        setPosts([]);
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [open, loadAdminPosts]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handlePasswordLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError('');
    setAuthMessage('');
    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setAuthError('Please enter both username/email and password.');
      return;
    }

    const emailCandidate = trimmedUser.includes('@') ? trimmedUser : '';
    if (!emailCandidate) {
      setAuthError(
        'Please enter your full admin email address in the Username field (for example, your Firebase email).'
      );
      return;
    }

    setAuthBusy(true);
    try {
      await signInWithEmailAndPassword(auth, emailCandidate, password);
      setPassword('');
    } catch (error) {
      setAuthError(getFriendlyAuthError(error));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError('');
    setAuthMessage('');
    setAuthBusy(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      setAuthError(getFriendlyAuthError(error));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setAuthBusy(true);
    setAuthError('');
    setAuthMessage('');
    try {
      await sendEmailVerification(user);
      setAuthMessage('Verification email sent. Check your inbox, verify, then sign in again.');
    } catch (error) {
      setAuthError(getFriendlyAuthError(error));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    setShowEditor(false);
    setEditingId(null);
    setPanelErr('');
    setPanelMsg('');
    await signOut(auth);
  };

  const startNewPost = () => {
    setEditingId(null);
    setDraft(createEmptyDraft());
    setEditorView('edit');
    setPanelErr('');
    setPanelMsg('');
    setShowEditor(true);
  };

  const startEditPost = (post: BlogPost) => {
    setEditingId(post.id);
    setDraft(postToDraft(post));
    setEditorView('edit');
    setPanelErr('');
    setPanelMsg('');
    setShowEditor(true);
  };

  const updateBlock = (blockId: string, patch: Partial<BlogBlock>) => {
    setDraft((prev) => ({
      ...prev,
      blocks: prev.blocks.map((block) =>
        block.id === blockId ? { ...block, ...patch } : block
      )
    }));
  };

  const addBlock = (type: BlogBlockType) => {
    setDraft((prev) => {
      if (prev.blocks.length >= BLOG_LIMITS.blocksMax) return prev;
      return {
        ...prev,
        blocks: [...prev.blocks, createEmptyBlock(type)]
      };
    });
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    setDraft((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.blocks.length) return prev;
      const copy = [...prev.blocks];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return { ...prev, blocks: copy };
    });
  };

  const removeBlock = (blockId: string) => {
    setDraft((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((block) => block.id !== blockId)
    }));
  };

  const handleSavePost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPanelErr('');
    setPanelMsg('');

    const check = validateBlogDraft(draft);
    if (check.error) {
      setPanelErr(check.error);
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateBlogPost(editingId, draft);
        setPanelMsg('Blog post updated.');
      } else {
        await createBlogPost(draft);
        setPanelMsg('Blog post published.');
      }
      await loadAdminPosts();
      onPostsChanged();
      setShowEditor(false);
      setEditingId(null);
    } catch {
      setPanelErr('Could not save post. Please verify your admin permissions and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async (postId: string) => {
    setPanelErr('');
    setPanelMsg('');
    try {
      await deleteBlogPost(postId);
      setConfirmDeleteId(null);
      if (editingId === postId) {
        setShowEditor(false);
        setEditingId(null);
      }
      setPanelMsg('Blog post deleted.');
      await loadAdminPosts();
      onPostsChanged();
    } catch {
      setPanelErr('Could not delete post. Please try again.');
    }
  };

  const coverPreviewUrl = sanitizeMediaUrl(draft.coverImage);

  return (
    <div
      className="admin-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Blog Admin Panel"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="admin-modal">
        <div className="admin-modal-header">
          <div>
            <h2>
              Blog <span className="color">Admin Panel</span>
            </h2>
            <p className="admin-modal-sub">
              Manage blog posts, headings, paragraphs, image links, file paths, and colors.
            </p>
          </div>
          <div className="admin-header-actions">
            {user && (
              <button type="button" className="admin-btn admin-btn-ghost" onClick={handleLogout}>
                Sign Out
              </button>
            )}
            <button
              type="button"
              className="admin-close-btn"
              aria-label="Close Admin Panel"
              onClick={onClose}
            >
              &times;
            </button>
          </div>
        </div>

        <div className="admin-modal-body">
          {!authReady ? (
            <div className="admin-center-note">Checking sign-in status...</div>
          ) : !user ? (
            <div className="admin-login-wrap">
              <form className="admin-login-form" onSubmit={handlePasswordLogin} noValidate>
                <h3>Admin Sign In</h3>
                <p className="admin-hint">
                  Sign in with your authorized admin account ({ADMIN_EMAIL}).
                </p>

                <label className="admin-label">
                  Username / Email
                  <input
                    type="email"
                    className="admin-input"
                    placeholder={ADMIN_EMAIL}
                    autoComplete="username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                  />
                </label>

                <label className="admin-label">
                  Password
                  <input
                    type="password"
                    className="admin-input"
                    placeholder="Enter password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                </label>

                {authError && <p className="admin-msg err">{authError}</p>}
                {authMessage && <p className="admin-msg ok">{authMessage}</p>}

                <button type="submit" className="admin-btn admin-btn-primary" disabled={authBusy}>
                  {authBusy ? 'Signing In...' : 'Sign In'}
                </button>

                <div className="admin-divider">
                  <span>or</span>
                </div>

                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  disabled={authBusy}
                  onClick={() => void handleGoogleLogin()}
                >
                  Sign in with Google (Admin)
                </button>
              </form>
            </div>
          ) : !isAdmin ? (
            <div className="admin-center-note">
              <p className="admin-msg err">
                Signed in as <strong>{user.email}</strong>.{' '}
                {user.email === ADMIN_EMAIL && !user.emailVerified
                  ? 'Please verify your email address before managing blog posts.'
                  : 'This account does not have admin access.'}
              </p>
              {user.email === ADMIN_EMAIL && !user.emailVerified && (
                <button
                  type="button"
                  className="admin-btn admin-btn-primary"
                  disabled={authBusy}
                  onClick={() => void handleResendVerification()}
                >
                  Send Verification Email
                </button>
              )}
              {authMessage && <p className="admin-msg ok">{authMessage}</p>}
              {authError && <p className="admin-msg err">{authError}</p>}
            </div>
          ) : !showEditor ? (
            <div className="admin-list-view">
              <div className="admin-toolbar">
                <span className="admin-count">
                  {posts.length} {posts.length === 1 ? 'post' : 'posts'}
                </span>
                <button
                  type="button"
                  className="admin-btn admin-btn-primary"
                  onClick={startNewPost}
                >
                  + Add New Blog Post
                </button>
              </div>

              {panelErr && <p className="admin-msg err">{panelErr}</p>}
              {panelMsg && <p className="admin-msg ok">{panelMsg}</p>}

              {loadingPosts ? (
                <div className="admin-center-note">Loading posts...</div>
              ) : posts.length === 0 ? (
                <div className="admin-empty-box">
                  <p>No blog posts yet.</p>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={startNewPost}
                  >
                    Create Your First Post
                  </button>
                </div>
              ) : (
                <div className="admin-post-list">
                  {posts.map((post) => (
                    <div key={post.id} className="admin-post-row">
                      <div className="admin-post-info">
                        <span
                          className="admin-color-dot"
                          style={{ backgroundColor: post.accentColor }}
                          aria-hidden="true"
                        />
                        <div>
                          <div className="admin-post-title">{post.title}</div>
                          <div className="admin-post-meta">
                            <span>{post.dateLabel}</span>
                            <span
                              className={
                                post.published ? 'admin-status-tag pub' : 'admin-status-tag draft'
                              }
                            >
                              {post.published ? 'Published' : 'Draft'}
                            </span>
                            <span>{post.blocks.length} blocks</span>
                          </div>
                        </div>
                      </div>

                      <div className="admin-post-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn-ghost"
                          onClick={() => startEditPost(post)}
                        >
                          Edit
                        </button>
                        {confirmDeleteId === post.id ? (
                          <div className="admin-confirm-del">
                            <button
                              type="button"
                              className="admin-btn admin-btn-danger"
                              onClick={() => void handleConfirmDelete(post.id)}
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              className="admin-btn admin-btn-ghost"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="admin-btn admin-btn-ghost danger-text"
                            onClick={() => setConfirmDeleteId(post.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <form className="admin-editor-form" onSubmit={handleSavePost} noValidate>
              <div className="admin-toolbar">
                <button
                  type="button"
                  className="admin-btn admin-btn-ghost"
                  onClick={() => setShowEditor(false)}
                >
                  &larr; All Posts
                </button>
                <div className="admin-view-tabs">
                  <button
                    type="button"
                    className={
                      editorView === 'edit' ? 'admin-btn admin-btn-secondary active' : 'admin-btn admin-btn-ghost'
                    }
                    onClick={() => setEditorView('edit')}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className={
                      editorView === 'preview' ? 'admin-btn admin-btn-secondary active' : 'admin-btn admin-btn-ghost'
                    }
                    onClick={() => setEditorView('preview')}
                  >
                    Preview
                  </button>
                </div>
              </div>

              {panelErr && <p className="admin-msg err">{panelErr}</p>}

              {editorView === 'preview' ? (
                <div className="admin-preview-box">
                  <BlogPostRenderer
                    title={draft.title}
                    dateLabel={draft.dateLabel}
                    excerpt={draft.excerpt}
                    coverImage={draft.coverImage}
                    coverAlt={draft.coverAlt}
                    accentColor={draft.accentColor}
                    backgroundColor={draft.backgroundColor}
                    textColor={draft.textColor}
                    blocks={draft.blocks}
                  />
                </div>
              ) : (
                <div className="admin-editor-fields">
                  <div className="admin-grid-2">
                    <label className="admin-label">
                      Post Title *
                      <input
                        type="text"
                        className="admin-input"
                        maxLength={BLOG_LIMITS.titleMax}
                        placeholder="Enter blog post heading"
                        value={draft.title}
                        onChange={(event) =>
                          setDraft((prev) => ({ ...prev, title: event.target.value }))
                        }
                      />
                    </label>

                    <label className="admin-label">
                      Date Label
                      <input
                        type="text"
                        className="admin-input"
                        maxLength={BLOG_LIMITS.dateMax}
                        placeholder="30 Dec, 2026"
                        value={draft.dateLabel}
                        onChange={(event) =>
                          setDraft((prev) => ({ ...prev, dateLabel: event.target.value }))
                        }
                      />
                    </label>
                  </div>

                  <label className="admin-label">
                    Short Summary (shown on blog card)
                    <textarea
                      className="admin-textarea"
                      rows={2}
                      maxLength={BLOG_LIMITS.excerptMax}
                      placeholder="Write a short excerpt..."
                      value={draft.excerpt}
                      onChange={(event) =>
                        setDraft((prev) => ({ ...prev, excerpt: event.target.value }))
                      }
                    />
                  </label>

                  <div className="admin-grid-2">
                    <label className="admin-label">
                      Cover Image URL or File Path
                      <input
                        type="text"
                        className="admin-input"
                        maxLength={BLOG_LIMITS.urlMax}
                        placeholder="https://... or /images/slider/slide1.png"
                        value={draft.coverImage}
                        onChange={(event) =>
                          setDraft((prev) => ({ ...prev, coverImage: event.target.value }))
                        }
                      />
                    </label>

                    <label className="admin-label">
                      Quick Local File Path
                      <select
                        className="admin-select"
                        value=""
                        onChange={(event) => {
                          if (!event.target.value) return;
                          setDraft((prev) => ({ ...prev, coverImage: event.target.value }));
                        }}
                      >
                        <option value="">Choose site image path...</option>
                        {SITE_MEDIA_PATHS.map((item) => (
                          <option key={item.path} value={item.path}>
                            {item.label} ({item.path})
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="admin-grid-2">
                    <label className="admin-label">
                      Cover Image Alt Text
                      <input
                        type="text"
                        className="admin-input"
                        maxLength={BLOG_LIMITS.altMax}
                        placeholder="Describe the cover image"
                        value={draft.coverAlt}
                        onChange={(event) =>
                          setDraft((prev) => ({ ...prev, coverAlt: event.target.value }))
                        }
                      />
                    </label>

                    {coverPreviewUrl && (
                      <div className="admin-cover-preview">
                        <img src={coverPreviewUrl} alt={draft.coverAlt || 'Cover preview'} />
                      </div>
                    )}
                  </div>

                  <div className="admin-color-row">
                    <label className="admin-color-field">
                      <span>Accent Color</span>
                      <div>
                        <input
                          type="color"
                          value={draft.accentColor}
                          onChange={(event) =>
                            setDraft((prev) => ({ ...prev, accentColor: event.target.value }))
                          }
                        />
                        <input
                          type="text"
                          className="admin-input admin-hex"
                          maxLength={7}
                          value={draft.accentColor}
                          onChange={(event) =>
                            setDraft((prev) => ({ ...prev, accentColor: event.target.value }))
                          }
                        />
                      </div>
                    </label>

                    <label className="admin-color-field">
                      <span>Background</span>
                      <div>
                        <input
                          type="color"
                          value={draft.backgroundColor}
                          onChange={(event) =>
                            setDraft((prev) => ({ ...prev, backgroundColor: event.target.value }))
                          }
                        />
                        <input
                          type="text"
                          className="admin-input admin-hex"
                          maxLength={7}
                          value={draft.backgroundColor}
                          onChange={(event) =>
                            setDraft((prev) => ({ ...prev, backgroundColor: event.target.value }))
                          }
                        />
                      </div>
                    </label>

                    <label className="admin-color-field">
                      <span>Text Color</span>
                      <div>
                        <input
                          type="color"
                          value={draft.textColor}
                          onChange={(event) =>
                            setDraft((prev) => ({ ...prev, textColor: event.target.value }))
                          }
                        />
                        <input
                          type="text"
                          className="admin-input admin-hex"
                          maxLength={7}
                          value={draft.textColor}
                          onChange={(event) =>
                            setDraft((prev) => ({ ...prev, textColor: event.target.value }))
                          }
                        />
                      </div>
                    </label>

                    <label className="admin-checkbox-label">
                      <input
                        type="checkbox"
                        checked={draft.published}
                        onChange={(event) =>
                          setDraft((prev) => ({ ...prev, published: event.target.checked }))
                        }
                      />
                      <span>Published</span>
                    </label>
                  </div>

                  <div className="admin-blocks-section">
                    <div className="admin-blocks-head">
                      <h3>Content Blocks ({draft.blocks.length}/{BLOG_LIMITS.blocksMax})</h3>
                      <div className="admin-add-blocks">
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          onClick={() => addBlock('heading')}
                        >
                          + Heading
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          onClick={() => addBlock('paragraph')}
                        >
                          + Paragraph
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          onClick={() => addBlock('image')}
                        >
                          + Image / Path
                        </button>
                      </div>
                    </div>

                    {draft.blocks.map((block, index) => (
                      <div key={block.id} className="admin-block-card">
                        <div className="admin-block-bar">
                          <span className="admin-block-type">
                            {block.type === 'heading'
                              ? 'Heading'
                              : block.type === 'image'
                                ? 'Image / File Path'
                                : 'Paragraph'}
                          </span>
                          <div className="admin-block-tools">
                            <button
                              type="button"
                              aria-label="Move block up"
                              disabled={index === 0}
                              onClick={() => moveBlock(index, -1)}
                            >
                              &uarr;
                            </button>
                            <button
                              type="button"
                              aria-label="Move block down"
                              disabled={index === draft.blocks.length - 1}
                              onClick={() => moveBlock(index, 1)}
                            >
                              &darr;
                            </button>
                            <button
                              type="button"
                              aria-label="Delete block"
                              className="danger-text"
                              onClick={() => removeBlock(block.id)}
                            >
                              &times;
                            </button>
                          </div>
                        </div>

                        {block.type === 'heading' && (
                          <div className="admin-grid-2">
                            <input
                              type="text"
                              className="admin-input"
                              maxLength={BLOG_LIMITS.blockTextMax}
                              placeholder="Heading text"
                              value={block.text}
                              onChange={(event) =>
                                updateBlock(block.id, { text: event.target.value })
                              }
                            />
                            <select
                              className="admin-select"
                              value={block.level ?? 2}
                              onChange={(event) =>
                                updateBlock(block.id, {
                                  level: Number(event.target.value) === 3 ? 3 : 2
                                })
                              }
                            >
                              <option value={2}>Heading H2 (Large)</option>
                              <option value={3}>Heading H3 (Subheading)</option>
                            </select>
                          </div>
                        )}

                        {block.type === 'paragraph' && (
                          <textarea
                            className="admin-textarea"
                            rows={3}
                            maxLength={BLOG_LIMITS.blockTextMax}
                            placeholder="Write paragraph text..."
                            value={block.text}
                            onChange={(event) =>
                              updateBlock(block.id, { text: event.target.value })
                            }
                          />
                        )}

                        {block.type === 'image' && (
                          <div className="admin-grid-2">
                            <input
                              type="text"
                              className="admin-input"
                              maxLength={BLOG_LIMITS.urlMax}
                              placeholder="https://... or /images/... file path"
                              value={block.url}
                              onChange={(event) =>
                                updateBlock(block.id, { url: event.target.value })
                              }
                            />
                            <select
                              className="admin-select"
                              value=""
                              onChange={(event) => {
                                if (!event.target.value) return;
                                updateBlock(block.id, { url: event.target.value });
                              }}
                            >
                              <option value="">Insert site file path...</option>
                              {SITE_MEDIA_PATHS.map((item) => (
                                <option key={item.path} value={item.path}>
                                  {item.label}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              className="admin-input"
                              maxLength={BLOG_LIMITS.altMax}
                              placeholder="Image caption / alt text"
                              value={block.alt}
                              onChange={(event) =>
                                updateBlock(block.id, { alt: event.target.value })
                              }
                            />
                          </div>
                        )}

                        <div className="admin-block-colors">
                          <label>
                            <span>Text Color</span>
                            <input
                              type="color"
                              value={block.color || draft.textColor}
                              onChange={(event) =>
                                updateBlock(block.id, { color: event.target.value })
                              }
                            />
                          </label>
                          <label>
                            <span>Highlight Bg</span>
                            <input
                              type="color"
                              value={block.bgColor || draft.backgroundColor}
                              onChange={(event) =>
                                updateBlock(block.id, { bgColor: event.target.value })
                              }
                            />
                          </label>
                          {(block.color || block.bgColor) && (
                            <button
                              type="button"
                              className="admin-link-reset"
                              onClick={() => updateBlock(block.id, { color: '', bgColor: '' })}
                            >
                              Reset colors
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="admin-form-footer">
                <button
                  type="button"
                  className="admin-btn admin-btn-ghost"
                  onClick={() => setShowEditor(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Post'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

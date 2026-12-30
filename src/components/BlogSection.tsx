import { useCallback, useEffect, useState } from 'react';
import { fetchPublishedBlogPosts } from '../services/blogService';
import type { BlogPost, ThemeId } from '../types';
import { sanitizeHexColor, sanitizeMediaUrl } from '../utils/blogValidation';
import { BlogAdminModal } from './BlogAdminModal';
import { BlogPostRenderer } from './BlogPostRenderer';
import { ColorChanger } from './ColorChanger';
import { Footer } from './Footer';

interface BlogSectionProps {
  themeId: ThemeId;
  onSelectTheme: (theme: ThemeId) => void;
}

export function BlogSection({ themeId, onSelectTheme }: BlogSectionProps) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePost, setActivePost] = useState<BlogPost | null>(null);
  const [adminOpen, setAdminOpen] = useState(() => window.location.hash === '#admin');

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchPublishedBlogPosts();
      setPosts(data);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash === '#admin') {
        setAdminOpen(true);
      }
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  useEffect(() => {
    if (!activePost) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActivePost(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activePost]);

  const closeAdmin = () => {
    setAdminOpen(false);
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', '#blog');
    }
  };

  return (
    <section id="blog" aria-label="Blog">
      <ColorChanger themeId={themeId} onSelectTheme={onSelectTheme} />

      <div className="blog-header">
        Blogs
        <span className="header-caption">
          My Latest <span className="color">Blog Posts.</span>
        </span>
        <div className="blog-admin-trigger-wrap">
          <button
            type="button"
            className="blog-admin-trigger"
            onClick={() => setAdminOpen(true)}
          >
            Admin Panel
          </button>
        </div>
      </div>

      <div className="blog-content">
        {loading ? (
          <div className="blog-empty-state">
            <p>Loading blog posts...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="blog-empty-state">
            <h3>No blog posts yet</h3>
            <p>Check back soon for new posts, or sign in via the Admin Panel to publish one.</p>
          </div>
        ) : (
          posts.map((post) => {
            const safeCover = sanitizeMediaUrl(post.coverImage);
            const safeAccent = sanitizeHexColor(post.accentColor, '#c70039');
            const safeBg = sanitizeHexColor(post.backgroundColor, '#16161a');
            const safeText = sanitizeHexColor(post.textColor, '#f5f5f5');

            return (
              <article
                key={post.id}
                className="blogs blog-card-dynamic"
                style={{
                  backgroundColor: safeBg,
                  color: safeText,
                  borderColor: `${safeAccent}66`
                }}
              >
                <button
                  type="button"
                  className="blog-card-btn"
                  onClick={() => setActivePost(post)}
                >
                  {safeCover && (
                    <div className="img">
                      <img
                        src={safeCover}
                        alt={post.coverAlt || post.title}
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="blog-date" style={{ backgroundColor: safeAccent }}>
                        {post.dateLabel}
                      </div>
                    </div>
                  )}
                  <div className="blog-text" style={{ color: safeText }}>
                    {!safeCover && (
                      <span
                        className="blog-date-inline"
                        style={{ backgroundColor: safeAccent }}
                      >
                        {post.dateLabel}
                      </span>
                    )}
                    <h3 style={{ color: safeAccent }}>{post.title}</h3>
                    {post.excerpt && <p style={{ color: safeText }}>{post.excerpt}</p>}
                  </div>
                </button>
              </article>
            );
          })
        )}
      </div>

      {activePost && (
        <div
          className="admin-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={activePost.title}
          onClick={(event) => {
            if (event.target === event.currentTarget) setActivePost(null);
          }}
        >
          <div className="blog-reader-modal">
            <button
              type="button"
              className="blog-reader-close"
              aria-label="Close blog post"
              onClick={() => setActivePost(null)}
            >
              &times;
            </button>
            <BlogPostRenderer
              title={activePost.title}
              dateLabel={activePost.dateLabel}
              excerpt={activePost.excerpt}
              coverImage={activePost.coverImage}
              coverAlt={activePost.coverAlt}
              accentColor={activePost.accentColor}
              backgroundColor={activePost.backgroundColor}
              textColor={activePost.textColor}
              blocks={activePost.blocks}
            />
          </div>
        </div>
      )}

      <BlogAdminModal
        open={adminOpen}
        onClose={closeAdmin}
        onPostsChanged={() => void loadPosts()}
      />

      <Footer />
    </section>
  );
}

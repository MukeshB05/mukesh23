import { BLOG_POSTS } from '../data/siteData';
import type { ThemeId } from '../types';
import { ColorChanger } from './ColorChanger';
import { Footer } from './Footer';

interface BlogSectionProps {
  themeId: ThemeId;
  onSelectTheme: (theme: ThemeId) => void;
}

export function BlogSection({ themeId, onSelectTheme }: BlogSectionProps) {
  return (
    <section id="blog" aria-label="Blog">
      <ColorChanger themeId={themeId} onSelectTheme={onSelectTheme} />

      <div className="blog-header">
        Blogs
        <span className="header-caption">
          My Latest <span className="color">Blog Posts.</span>
        </span>
      </div>

      <div className="blog-content">
        {BLOG_POSTS.map((post) => (
          <article key={post.id} className="blogs">
            <a href="#blog" onClick={(event) => event.preventDefault()}>
              <div className="img">
                <img src={post.image} alt={post.imageAlt} loading="lazy" decoding="async" />
                <div className="blog-date">{post.date}</div>
              </div>
              <div className="blog-text">
                <h3>{post.title}</h3>
                <p>{post.excerpt}</p>
              </div>
            </a>
          </article>
        ))}
      </div>

      <Footer />
    </section>
  );
}

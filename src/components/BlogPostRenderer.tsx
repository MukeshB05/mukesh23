import type { BlogBlock } from '../types';
import { sanitizeHexColor, sanitizeMediaUrl } from '../utils/blogValidation';

interface BlogPostRendererProps {
  title: string;
  dateLabel: string;
  excerpt?: string;
  coverImage: string;
  coverAlt: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  blocks: BlogBlock[];
}

export function BlogPostRenderer({
  title,
  dateLabel,
  excerpt,
  coverImage,
  coverAlt,
  accentColor,
  backgroundColor,
  textColor,
  blocks
}: BlogPostRendererProps) {
  const safeAccent = sanitizeHexColor(accentColor, '#c70039');
  const safeBg = sanitizeHexColor(backgroundColor, '#16161a');
  const safeText = sanitizeHexColor(textColor, '#f5f5f5');
  const safeCover = sanitizeMediaUrl(coverImage);

  return (
    <article
      className="blog-reader-article"
      style={{
        backgroundColor: safeBg,
        color: safeText,
        borderColor: `${safeAccent}66`
      }}
    >
      {safeCover && (
        <div className="blog-reader-cover">
          <img src={safeCover} alt={coverAlt || title} loading="lazy" decoding="async" />
        </div>
      )}

      <div className="blog-reader-body">
        <div className="blog-reader-meta">
          <span className="blog-reader-date" style={{ backgroundColor: safeAccent }}>
            {dateLabel || 'Draft'}
          </span>
        </div>

        <h1 className="blog-reader-title" style={{ color: safeAccent }}>
          {title || 'Untitled Blog Post'}
        </h1>

        {excerpt && <p className="blog-reader-excerpt">{excerpt}</p>}

        <div className="blog-reader-blocks">
          {blocks.map((block) => {
            const blockColor = block.color ? sanitizeHexColor(block.color, safeText) : undefined;
            const blockBg = block.bgColor ? sanitizeHexColor(block.bgColor, '') : undefined;

            if (block.type === 'heading') {
              const HeadingTag = block.level === 3 ? 'h3' : 'h2';
              return (
                <HeadingTag
                  key={block.id}
                  className={
                    block.level === 3
                      ? 'blog-block-heading blog-block-h3'
                      : 'blog-block-heading blog-block-h2'
                  }
                  style={{
                    color: blockColor || safeAccent,
                    backgroundColor: blockBg || undefined,
                    padding: blockBg ? '10px 14px' : undefined,
                    borderRadius: blockBg ? '8px' : undefined
                  }}
                >
                  {block.text}
                </HeadingTag>
              );
            }

            if (block.type === 'image') {
              const safeUrl = sanitizeMediaUrl(block.url);
              if (!safeUrl) return null;
              return (
                <figure
                  key={block.id}
                  className="blog-block-figure"
                  style={{
                    backgroundColor: blockBg || undefined,
                    padding: blockBg ? '10px' : undefined,
                    borderRadius: blockBg ? '10px' : undefined
                  }}
                >
                  <img
                    src={safeUrl}
                    alt={block.alt || title}
                    loading="lazy"
                    decoding="async"
                  />
                  {block.alt && (
                    <figcaption style={{ color: blockColor || undefined }}>{block.alt}</figcaption>
                  )}
                </figure>
              );
            }

            return (
              <p
                key={block.id}
                className="blog-block-paragraph"
                style={{
                  color: blockColor || safeText,
                  backgroundColor: blockBg || undefined,
                  padding: blockBg ? '12px 16px' : undefined,
                  borderRadius: blockBg ? '8px' : undefined
                }}
              >
                {block.text}
              </p>
            );
          })}
        </div>
      </div>
    </article>
  );
}

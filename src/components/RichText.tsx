import Link from 'next/link'
import type { ReactNode } from 'react'

import type { LexicalNode } from '@/lib/types'

import { StoryVideo } from './StoryVideo'

/**
 * Renders the story body as written in the admin's editor (Payload's Lexical JSON).
 * Covers paragraphs, headings, lists, quotes, pull quotes, links, images, dividers and text styling.
 */

const IS_BOLD = 1
const IS_ITALIC = 2
const IS_STRIKETHROUGH = 4
const IS_UNDERLINE = 8
const IS_CODE = 16
const IS_SUBSCRIPT = 32
const IS_SUPERSCRIPT = 64

const ALIGN: Record<string, string> = { center: 'text-center', right: 'text-right', justify: 'text-justify' }

function text(node: LexicalNode, key: number): ReactNode {
  let out: ReactNode = node.text ?? ''
  const f = typeof node.format === 'number' ? node.format : 0
  if (f & IS_CODE) out = <code>{out}</code>
  if (f & IS_SUBSCRIPT) out = <sub>{out}</sub>
  if (f & IS_SUPERSCRIPT) out = <sup>{out}</sup>
  if (f & IS_STRIKETHROUGH) out = <s>{out}</s>
  if (f & IS_UNDERLINE) out = <u>{out}</u>
  if (f & IS_ITALIC) out = <em>{out}</em>
  if (f & IS_BOLD) out = <strong>{out}</strong>
  return <span key={key}>{out}</span>
}

function safeHref(url: string | undefined) {
  if (!url) return null
  try {
    const u = new URL(url, 'https://x.invalid')
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(u.protocol) ? url : null
  } catch {
    return null
  }
}

function children(node: LexicalNode): ReactNode[] {
  return (node.children ?? []).map((c, i) => render(c, i))
}

function render(node: LexicalNode, key: number): ReactNode {
  const align = typeof node.format === 'string' ? (ALIGN[node.format] ?? undefined) : undefined

  switch (node.type) {
    case "text":
      return text(node, key);
    case "linebreak":
      return <br key={key} />;
    case "tab":
      return <span key={key}> </span>;
    case "paragraph": {
      const kids = children(node);
      return kids.length ? (
        <p key={key} className={align}>
          {kids}
        </p>
      ) : null;
    }
    case "heading": {
      const Tag = (
        ["h2", "h3", "h4", "h5", "h6"].includes(node.tag ?? "")
          ? node.tag
          : "h2"
      ) as "h2";
      return (
        <Tag key={key} className={align}>
          {children(node)}
        </Tag>
      );
    }
    case "quote":
      return <blockquote key={key}>{children(node)}</blockquote>;
    case "block": {
      // Editor blocks from the "+" menu. Pull quote: the quote, then "— who said it".
      const f = node.fields;
      if (f?.blockType === "pullQuote" && f.quote) {
        return (
          <figure key={key} className="pull-quote">
            <blockquote>
              <p>{f.quote}</p>
            </blockquote>
            {f.attribution && <figcaption>— {f.attribution}</figcaption>}
          </figure>
        );
      }
      if (f?.blockType === "youtube" && f.id) {
        return (
          <figure key={key}>
            <StoryVideo
              youTube={f.id}
              upright={f.upright}
              title={f.caption || "YouTube video"}
            />
            {f.caption && <figcaption>{f.caption}</figcaption>}
          </figure>
        );
      }
      return null;
    }
    case "list":
      return node.listType === "number" ? (
        <ol key={key}>{children(node)}</ol>
      ) : (
        <ul key={key}>{children(node)}</ul>
      );
    case "listitem":
      return <li key={key}>{children(node)}</li>;
    case "table":
      return (
        <div key={key} className="my-6 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left font-sans text-sm">
            <tbody>{children(node)}</tbody>
          </table>
        </div>
      );
    case "tablerow":
      return (
        <tr key={key} className="border-b border-line">
          {children(node)}
        </tr>
      );
    case "tablecell": {
      const cell = node as LexicalNode & {
        headerState?: number;
        colSpan?: number;
        rowSpan?: number;
      };
      const Tag = cell.headerState ? "th" : "td";
      return (
        <Tag
          key={key}
          colSpan={cell.colSpan}
          rowSpan={cell.rowSpan}
          className="px-3 py-3 align-top [&_p]:m-0"
        >
          {children(node)}
        </Tag>
      );
    }
    case "horizontalrule":
      return <hr key={key} />;
    case "link":
    case "autolink": {
      const fields = node.fields ?? {};
      // Internal links point at another story in the admin.
      const doc = fields.doc?.value as
        | { slug?: string; category?: { slug?: string } }
        | undefined;
      const internal =
        fields.linkType === "internal" && doc?.slug
          ? `/${doc.category?.slug ?? "news"}/${doc.slug}`
          : null;
      if (internal) {
        return (
          <Link key={key} href={internal}>
            {children(node)}
          </Link>
        );
      }
      const href = safeHref(fields.url ?? node.url);
      if (!href) return <span key={key}>{children(node)}</span>;
      const external = /^https?:/.test(href);
      return (
        <a
          key={key}
          href={href}
          target={fields.newTab || external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
        >
          {children(node)}
        </a>
      );
    }
    case "upload": {
      const m = node.value as
        | {
            url?: string;
            alt?: string;
            caption?: string;
            credit?: string;
            width?: number;
            height?: number;
            mimeType?: string;
            sizes?: { card?: { url?: string }; hero?: { url?: string } };
          }
        | undefined;
      const src = m?.sizes?.hero?.url || m?.sizes?.card?.url || m?.url;
      if (!src) return null;
      const video = m?.mimeType?.startsWith("video/");
      return (
        <figure key={key}>
          {video ? (
            <StoryVideo
              src={src}
              type={m?.mimeType}
              title={m?.alt || m?.caption || "Video"}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={m?.alt ?? ""} loading="lazy" />
          )}
          {(m?.caption || m?.credit) && (
            <figcaption>
              {m?.caption}
              {m?.caption && m?.credit ? " · " : ""}
              {m?.credit}
            </figcaption>
          )}
        </figure>
      );
    }
    default:
      // Unknown node types (custom blocks added later) fall back to their text content.
      return node.children ? <div key={key}>{children(node)}</div> : null;
  }
}

/**
 * `inserts` places extra blocks (ads) after a given top-level paragraph, counted from 0.
 * Anything aimed past the end of the story goes at the end.
 */
export function RichText({ content, inserts = {} }: { content: { root: LexicalNode } | null; inserts?: Record<number, ReactNode> }) {
  if (!content?.root) return null
  const nodes = content.root.children ?? []
  const out: ReactNode[] = []
  nodes.forEach((n, i) => {
    out.push(render(n, i))
    if (inserts[i] !== undefined) out.push(<div key={`insert-${i}`} className="font-sans">{inserts[i]}</div>)
  })
  for (const [at, node] of Object.entries(inserts)) {
    if (Number(at) >= nodes.length) out.push(<div key={`insert-${at}`} className="font-sans">{node}</div>)
  }
  return <div className="story-body">{out}</div>
}

/** Plain text of the story (for word count / reading time). */
export function plainText(node: LexicalNode | undefined): string {
  if (!node) return ''
  if (node.type === 'text') return node.text ?? ''
  return (node.children ?? []).map(plainText).join(' ')
}

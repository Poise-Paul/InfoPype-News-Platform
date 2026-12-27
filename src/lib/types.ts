/** Shapes returned by the InfoPype admin (Payload CMS). Only the fields the site uses. */

export type MediaSizes = {
  thumbnail?: string | null;
  card?: string | null;
  hero?: string | null;
};

export type Media = {
  url: string | null;
  alt?: string | null;
  caption?: string | null;
  credit?: string | null;
  width?: number | null;
  height?: number | null;
  mimeType?: string | null;
  sizes: MediaSizes;
};

/** A story's main video: a YouTube video, or a clip uploaded in the admin. */
export type StoryVideo =
  | { type: "youtube"; id: string; upright: boolean }
  | {
      type: "file";
      url: string;
      mimeType: string;
      caption: string | null;
      credit: string | null;
    };

export type SectionRef = { id: number; name: string; slug: string };
export type TagRef = { id: number; name: string; slug: string };
/** A story's home country edition. */
export type EditionRef = { code: string; name: string; flag: string | null };
export type AuthorRef = {
  id: number;
  name: string;
  jobTitle?: string | null;
  avatar?: string | null;
};

/** A story as shown on cards and lists. */
export type StoryCard = {
  id: number;
  title: string;
  subtitle: string | null;
  excerpt: string | null;
  slug: string;
  publishedAt: string | null;
  views: number;
  category: SectionRef | null;
  sections: SectionRef[];
  author: AuthorRef | null;
  featuredImage: Media | null;
  pinned: { breaking: boolean; trending: boolean; top: boolean };
  /** Marked Featured in the admin (approved by an Admin before going live): shown with a label. */
  featured: boolean;
  /** Has a main video: cards show a play mark. */
  hasVideo: boolean;
  edition: EditionRef | null;
};

/** Lexical rich-text JSON as stored by Payload. */
export type LexicalNode = {
  type: string;
  version?: number;
  children?: LexicalNode[];
  text?: string;
  format?: number | string;
  tag?: string;
  listType?: "bullet" | "number" | "check";
  checked?: boolean;
  url?: string;
  fields?: {
    url?: string;
    newTab?: boolean;
    linkType?: "custom" | "internal";
    doc?: { value?: unknown };
    /** Editor blocks (type "block"): which block, plus its own fields. */
    blockType?: string;
    quote?: string;
    attribution?: string | null;
    /** YouTube block: the video ID, whether it is an upright Short, and its caption. */
    id?: string;
    upright?: boolean;
    caption?: string | null;
  };
  value?: unknown;
  relationTo?: string;
  [key: string]: unknown;
};

export type Story = StoryCard & {
  content: { root: LexicalNode } | null;
  /** ⚡ Quick gist points shown under the main photo; empty = no box. */
  gist: string[];
  video: StoryVideo | null;
  tags: TagRef[];
  metaTitle: string | null;
  metaDescription: string | null;
  socialCaption: string | null;
  sourceName?: string | null;
  sourceUrl?: string | null;
  updatedAt: string;
  /** Every live country edition the story runs in, home first ("ng", "gh", …). */
  editions: string[];
};

/** A country edition as set up in the admin (Admin › Countries). */
export type Edition = EditionRef & {
  domain: string | null;
  active: boolean;
  language: string;
  timeZone: string;
  tagline: string | null;
};

export type Navigation = { main: SectionRef[]; more: SectionRef[] };

export type Section = SectionRef & { description: string | null };

export type SiteSettings = {
  siteName: string;
  tagline: string | null;
  contactEmail: string | null;
  /** Homepage contact box (Settings → General): hidden when both are empty. */
  contactBox: { email: string | null; whatsapp: string | null };
  breakingTickerText: string | null;
  social: Partial<
    Record<
      | "linkedin"
      | "facebook"
      | "instagram"
      | "x"
      | "threads"
      | "bluesky"
      | "tiktok"
      | "whatsappChannel"
      | "telegram"
      | "lekeelekee",
      string
    >
  >;
  /** Live scores box (admin → Site settings → Live scores). The scores themselves come from the admin. */
  liveScores: {
    enabled: boolean;
    max: number;
  };
};

export type Paged<T> = {
  docs: T[];
  page: number;
  totalPages: number;
  totalDocs: number;
};

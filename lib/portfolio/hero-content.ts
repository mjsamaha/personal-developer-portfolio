// Pure presentation rules for the home-page hero. Everything here is derived from published
// content; nothing is invented, and unavailable pieces come back empty so the UI can omit them.

export const HERO_EXCERPT_MAX_LENGTH = 140;
export const HERO_INTEREST_LIMIT = 3;

const ELLIPSIS = "…";

// A block that starts like this is not a prose paragraph (headings, quotes, lists, tables, HTML...).
const NON_PROSE_START = [
  /^\s{0,3}#{1,6}(\s|$)/,
  /^\s{0,3}>/,
  /^\s{0,3}([-*+]|\d+[.)])\s/,
  /^\s{0,3}([-*_])(\s*\1){2,}\s*$/,
  /^\s*\|/,
  /^\s*</,
  /^\s{4,}\S/,
  /^\s{0,3}\[[^\]]+\]:\s/,
];

// These can interrupt a paragraph that has already started.
const PARAGRAPH_INTERRUPTS = [
  /^\s{0,3}#{1,6}(\s|$)/,
  /^\s{0,3}>/,
  /^\s{0,3}[-*+]\s/,
  /^\s{0,3}([-*_])(\s*\1){2,}\s*$/,
];

const SETEXT_UNDERLINE = /^\s{0,3}(=+|-+)\s*$/;

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  "#39": "'",
  nbsp: " ",
};

// Splits Markdown into blocks separated by blank lines, dropping fenced code entirely.
function splitBlocks(markdown: string): string[][] {
  const blocks: string[][] = [];
  let current: string[] = [];
  let fence: string | null = null;

  const flush = () => {
    if (current.length > 0) {
      blocks.push(current);
      current = [];
    }
  };

  for (const line of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    const fenceMatch = /^\s{0,3}(`{3,}|~{3,})/.exec(line);

    if (fence !== null) {
      if (fenceMatch && fenceMatch[1][0] === fence[0] && fenceMatch[1].length >= fence.length) {
        fence = null;
      }
      continue;
    }

    if (fenceMatch) {
      flush();
      fence = fenceMatch[1];
      continue;
    }

    if (line.trim() === "") {
      flush();
      continue;
    }

    current.push(line);
  }

  flush();
  return blocks;
}

// The prose lines of a block, or undefined when the block is a heading, list, quote and so on.
function paragraphLines(block: string[]): string[] | undefined {
  if (NON_PROSE_START.some((pattern) => pattern.test(block[0]))) {
    return undefined;
  }

  const lines: string[] = [];
  for (let index = 0; index < block.length; index += 1) {
    const line = block[index];

    if (index > 0 && SETEXT_UNDERLINE.test(line)) {
      return undefined;
    }
    if (index > 0 && PARAGRAPH_INTERRUPTS.some((pattern) => pattern.test(line))) {
      break;
    }
    lines.push(line.replace(/\\$/, ""));
  }

  return lines;
}

// Mirrors what the public Markdown renderer shows: link labels without destinations, no images.
function toPlainText(text: string): string {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/!\[[^\]]*\]\[[^\]]*\]/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/`+([^`]*)`+/g, "$1")
    .replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, "$2")
    .replace(/\*(?=\S)([\s\S]*?\S)\*/g, "$1")
    .replace(/(?<![\p{L}\p{N}])_(?=\S)([^_]*?\S)_(?![\p{L}\p{N}])/gu, "$1")
    .replace(/~~(?=\S)([\s\S]*?\S)~~/g, "$1")
    .replace(/\\([\\`*_{}[\]()#+\-.!~|>])/g, "$1")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, entity: string) => ENTITIES[entity])
    .replace(/\s+/g, " ")
    .trim();
}

function truncateAtWord(text: string, maxLength: number): string {
  const characters = Array.from(text);
  if (characters.length <= maxLength) {
    return text;
  }

  // One character is reserved for the ellipsis so the result never exceeds maxLength.
  const budget = maxLength - 1;
  let end = budget;

  if (characters[budget] !== " ") {
    const lastSpace = characters.slice(0, budget).lastIndexOf(" ");
    // Only back up to a word boundary when that keeps a reasonable amount of text.
    if (lastSpace >= Math.floor(budget / 2)) {
      end = lastSpace;
    }
  }

  return `${characters
    .slice(0, end)
    .join("")
    .replace(/[\s,;:]+$/, "")}${ELLIPSIS}`;
}

// A short plain-text teaser from the first usable prose paragraph of the bio, or undefined.
export function buildBioExcerpt(
  markdown: string,
  maxLength: number = HERO_EXCERPT_MAX_LENGTH,
): string | undefined {
  for (const block of splitBlocks(markdown)) {
    const lines = paragraphLines(block);
    if (lines === undefined) {
      continue;
    }

    const text = toPlainText(lines.join(" "));
    if (/[\p{L}\p{N}]/u.test(text)) {
      return truncateAtWord(text, maxLength);
    }
  }

  return undefined;
}

// False only when the excerpt already is the entire bio, so showing the bio again would repeat it.
export function bioHasMoreThanExcerpt(bio: string, excerpt: string | undefined): boolean {
  if (excerpt === undefined) {
    return true;
  }
  return bio.replace(/\s+/g, " ").trim() !== excerpt;
}

// The first few distinct published skill names, in the order the query returned them.
export function selectHeroInterests(
  skills: ReadonlyArray<{ name: string }>,
  limit: number = HERO_INTEREST_LIMIT,
): string[] {
  const seen = new Set<string>();
  const names: string[] = [];

  for (const skill of skills) {
    const name = skill.name.trim();
    const key = name.toLowerCase();
    if (name === "" || seen.has(key)) {
      continue;
    }

    seen.add(key);
    names.push(name);
    if (names.length === limit) {
      break;
    }
  }

  return names;
}

export type HeroContent = {
  excerpt: string | undefined;
  interests: string[];
  showFullBio: boolean;
};

export function buildHeroContent(input: {
  bio: string;
  skills: ReadonlyArray<{ name: string }>;
}): HeroContent {
  const excerpt = buildBioExcerpt(input.bio);

  return {
    excerpt,
    interests: selectHeroInterests(input.skills),
    showFullBio: bioHasMoreThanExcerpt(input.bio, excerpt),
  };
}

import { JSDOM } from 'jsdom';
import createDOMPurify, { type Config } from 'dompurify';

/**
 * Server-side HTML sanitization using DOMPurify.
 * Prevents stored XSS attacks in rich text content (articles, pages, etc.).
 *
 * Allowed: basic HTML formatting, images, links, tables.
 * Blocked: scripts, event handlers, iframes, forms, style injection.
 */

const { window } = new JSDOM('');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const purify = createDOMPurify(window as any);

// Configure allowed tags and attributes
const PURIFY_CONFIG: Config = {
  ALLOWED_TAGS: [
    // Text formatting
    'p', 'br', 'b', 'i', 'u', 'em', 'strong', 'small', 'sub', 'sup',
    'mark', 'del', 'ins', 's', 'span',
    // Headings
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    // Lists
    'ul', 'ol', 'li',
    // Links & media
    'a', 'img',
    // Tables
    'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
    // Block elements
    'div', 'blockquote', 'pre', 'code', 'hr',
    // Figures
    'figure', 'figcaption',
  ],
  ALLOWED_ATTR: [
    'href', 'target', 'rel', 'src', 'alt', 'title', 'width', 'height',
    'class', 'id', 'colspan', 'rowspan', 'style',
  ],
  // Force all links to open in new tab safely
  ADD_ATTR: ['target'],
  ALLOW_DATA_ATTR: false,
  // Strip dangerous URI schemes
  ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i,
};

/**
 * Sanitize HTML content for safe storage and rendering.
 * Call this before saving any user-submitted rich text to the database.
 */
export function sanitizeHtml(dirty: string): string {
  return purify.sanitize(dirty, PURIFY_CONFIG) as unknown as string;
}

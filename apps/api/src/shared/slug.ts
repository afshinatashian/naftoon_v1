import slugify from 'slugify';

/**
 * Generate a URL-friendly slug from a string.
 * Handles Persian/Arabic characters by transliterating or stripping them.
 *
 * @param text - The string to convert to a slug
 * @param appendId - Optional numeric ID to append for uniqueness (e.g., "my-title-123")
 */
export function generateSlug(text: string, appendId?: number): string {
  let slug = slugify(text, {
    lower: true,
    strict: true,   // Strip special characters
    trim: true,
  });

  // If slugify produced an empty string (e.g., all Persian chars),
  // fall back to a timestamp-based slug
  if (!slug) {
    slug = `item-${Date.now()}`;
  }

  if (appendId !== undefined) {
    slug = `${slug}-${appendId}`;
  }

  return slug;
}

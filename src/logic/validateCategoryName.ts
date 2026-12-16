import { s } from '../strings';
import { Category } from '../store/types';

// Returns an error line, or null if the name is fine. `selfId` = the category being renamed.
export function validateCategoryName(
  raw: string,
  categories: Category[],
  selfId?: string
): string | null {
  const name = raw.trim();
  if (!name) return s.categoryError.empty;
  if (name.length > 20) return s.categoryError.long;
  const key = name.toLowerCase();
  if (key === 'all' || key === 'inbox') return s.categoryError.reserved;
  if (categories.some((c) => c.id !== selfId && c.name.toLowerCase() === key))
    return s.categoryError.duplicate;
  return null;
}

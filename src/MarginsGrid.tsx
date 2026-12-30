/**
 * The limit of a margin field (TASK-0162): 0 to 600 px, and no more than leaves room for a panel beside the opposite one.
 * The fields themselves are rows of the table on Page set-up (`src/PageTable.tsx`, TASK-0164).
 * @format
 */
import {MIN_PANEL_PX} from './edits';
import type {Size} from './geometry';
import {MARGIN_MAX, type Margins} from './layouts';

const OPPOSITE: Record<keyof Margins, keyof Margins> = {top: 'bottom', bottom: 'top', left: 'right', right: 'left'};

/** The widest this margin may be. */
export function marginLimit(side: keyof Margins, margins: Margins, page: Size | null): number {
  if (!page) {
    return MARGIN_MAX;
  }
  const length = side === 'top' || side === 'bottom' ? page.height : page.width;
  return Math.max(0, Math.min(MARGIN_MAX, length - margins[OPPOSITE[side]] - MIN_PANEL_PX));
}

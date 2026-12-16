/**
 * The look the index tables share: releases, writings, projects, articles.
 *
 * The wrapper reaches 0.75rem past the column on each side, so a row's text
 * keeps the column's edge while its hover band gets room to breathe. The hover
 * lights the row as one rounded band: every cell takes the tint, and the
 * outer cells round its ends. A cell that ends the row only on some screens
 * (its neighbours hidden there) rounds itself with responsive classes where
 * the table uses it.
 */
export const INDEX_TABLE_WRAPPER = '-mx-3 overflow-x-auto'

export const INDEX_TABLE_ROW = 'group/row border-b border-white/5 last:border-0'

export const INDEX_TABLE_HEADER_CELL =
  'px-4 py-3 font-medium whitespace-nowrap first:pl-3 last:pr-3'

export const INDEX_TABLE_CELL =
  'transition-colors duration-300 group-hover/row:bg-white/4 motion-reduce:transition-none first:rounded-l-xl first:pl-3 last:rounded-r-xl last:pr-3'

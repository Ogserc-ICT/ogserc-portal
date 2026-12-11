// The design's data table (D-136): a dark green header row with white text, the same in both
// themes, then rows on the surface with a thin rule between them. Class names only, so a table
// keeps its own markup (captions, row headers, scroll region).

export const tableClasses = {
  frame: 'border border-edge bg-surface text-body',
  table: 'w-full border-collapse text-left text-sm',
  head: 'bg-table-head text-white',
  headCell: 'px-4 py-3 font-semibold',
  row: 'border-t border-edge align-top',
  cell: 'px-4 py-3',
} as const

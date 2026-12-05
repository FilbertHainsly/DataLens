import { auditDataset } from './audit.ts';
import type { Dataset, Issue, Rules } from './audit.ts';

export type CleaningOptions = { trim: boolean; remove: Issue[] };
/** Derive a new dataset without changing source values. Each excluded row is counted once. */
export function cleanDataset(source: Dataset, rules: Rules, options: CleaningOptions) {
  const audited = auditDataset(source, rules);
  const retained = audited.audited.filter(row => !row.issues.some(issue => options.remove.includes(issue)));
  let trimmedCells = 0;
  const rows = retained.map(row => row.values.map(value => {
    if (options.trim && value !== value.trim()) trimmedCells++;
    return options.trim ? value.trim() : value;
  }));
  const dataset = { headers: [...source.headers], rows };
  return { dataset, removed: source.rows.length - rows.length, trimmedCells, report: auditDataset(dataset, rules) };
}

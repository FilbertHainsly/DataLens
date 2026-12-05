export type Dataset = { headers: string[]; rows: string[][] };
export type Issue = 'missing' | 'duplicate' | 'invalid-label';
export type Rules = { labelColumn: string; allowedLabels: string[] };
export type AuditedRow = { index: number; values: string[]; issues: Issue[]; missingColumns: string[] };
export const MAX_ROWS = 20000;
export const MAX_COLUMNS = 100;
export const MAX_BYTES = 5 * 1024 * 1024;

/** Parse comma-separated CSV, including quoted fields, embedded newlines and escaped quotes. */
export function parseCSV(input: string): Dataset {
  const source = input.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let row: string[] = [], field = '', state: 'plain' | 'quoted' | 'closed' = 'plain';
  let recordStarted = false;
  const pushField = () => { row.push(field); field = ''; state = 'plain'; };
  const pushRow = () => {
    pushField();
    if (recordStarted || row.length > 1 || row[0] !== '') records.push(row);
    if (records.length > MAX_ROWS + 1) throw new Error(`Limit: ${MAX_ROWS.toLocaleString('en-US')} data rows.`);
    row = []; recordStarted = false;
  };
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (state === 'quoted') {
      if (c === '"') {
        if (source[i+1] === '"') { field += '"'; i++; }
        else state = 'closed';
      } else field += c;
      continue;
    }
    if (c === ',') { recordStarted = true; pushField(); continue; }
    if (c === '\r' || c === '\n') { if (c === '\r' && source[i+1] === '\n') i++; pushRow(); continue; }
    if (state === 'closed') throw new Error(`Unexpected character after closing quote in record ${records.length+1}.`);
    recordStarted = true;
    if (c === '"') {
      if (field !== '') throw new Error(`Unexpected quote in record ${records.length+1}.`);
      state = 'quoted';
    } else field += c;
  }
  if (state === 'quoted') throw new Error('Unclosed quoted CSV field.');
  if (recordStarted || row.length || field !== '') pushRow();
  if (!records.length) throw new Error('CSV is empty. Include a header and at least one data row.');
  const headers = records.shift()!.map(h => h.trim());
  if (headers.length > MAX_COLUMNS) throw new Error(`Limit: ${MAX_COLUMNS} columns.`);
  if (headers.some(h => !h)) throw new Error('Column names cannot be empty.');
  if (new Set(headers).size !== headers.length) throw new Error('Column names must be unique.');
  if (!records.length) throw new Error('CSV contains no data rows.');
  records.forEach((r,i) => { if (r.length !== headers.length) throw new Error(`Data row ${i+1}: expected ${headers.length} fields, found ${r.length}.`); });
  return {headers, rows: records};
}

export function auditDataset(dataset: Dataset, rules: Rules) {
  const {headers, rows} = dataset;
  const labelIndex = headers.indexOf(rules.labelColumn);
  const allowed = new Set(rules.allowedLabels.map(v => v.trim()).filter(Boolean));
  const seen = new Set<string>();
  const counts: Record<Issue, number> = {missing:0, duplicate:0, 'invalid-label':0};
  const missingByColumn = headers.map(() => 0);
  const uniqueByColumn = headers.map(() => new Set<string>());
  const distribution = new Map<string, number>();
  const audited: AuditedRow[] = rows.map((values,index) => {
    const issues: Issue[] = [], missingColumns: string[] = [];
    values.forEach((value,i) => {
      const v = value.trim();
      if (!v) { missingColumns.push(headers[i]); missingByColumn[i]++; }
      else uniqueByColumn[i].add(v);
    });
    if (missingColumns.length) issues.push('missing');
    const key = JSON.stringify(values.map(v => v.trim()));
    if (seen.has(key)) issues.push('duplicate'); else seen.add(key);
    if (labelIndex >= 0) {
      const label = values[labelIndex].trim();
      if (label) {
        distribution.set(label, (distribution.get(label) ?? 0)+1);
        if (allowed.size && !allowed.has(label)) issues.push('invalid-label');
      }
    }
    issues.forEach(issue => counts[issue]++);
    return {index:index+1, values, issues, missingColumns};
  });
  const clean = audited.filter(r => r.issues.length === 0);
  const missingCells = missingByColumn.reduce((a,b) => a+b,0);
  const quality = rows.length ? Math.round(clean.length/rows.length*1000)/10 : 0;
  return { audited, clean, counts, missingCells, quality,
    columns: headers.map((name,i) => ({name,missing:missingByColumn[i],unique:uniqueByColumn[i].size, completeness: rows.length ? (rows.length-missingByColumn[i])/rows.length*100 : 0})),
    distribution: [...distribution].map(([label,count]) => ({label,count})).sort((a,b) => b.count-a.count || a.label.localeCompare(b.label)) };
}

/** Spreadsheet formula injection protection is applied to every exported field. */
export function exportCSV(headers: string[], rows: string[][], protect = true): string {
  const encode = (value: string) => {
    const safe = protect && (/^[\s\uFEFF]*[=+\-@]/.test(value) || /^[\t\r\n]/.test(value)) ? "'"+value : value;
    return '"'+safe.replace(/"/g,'""')+'"';
  };
  return [headers,...rows].map(r => r.map(encode).join(',')).join('\r\n')+'\r\n';
}

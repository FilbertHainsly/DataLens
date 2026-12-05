'use client';

import { useMemo, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { auditDataset, exportCSV, parseCSV, MAX_BYTES, MAX_ROWS, MAX_COLUMNS } from '../lib/audit';
import type { Dataset, Issue } from '../lib/audit';
import { cleanDataset } from '../lib/clean';
import { DEMO } from '../lib/demo';

type Filter = 'all' | 'clean' | 'issues' | Issue;
type View = 'overview' | 'profile' | 'explorer' | 'cleaning';
const names: Record<Issue, string> = { missing: 'Missing values', duplicate: 'Duplicate rows', 'invalid-label': 'Invalid labels' };
const fmt = (n: number) => n.toLocaleString('en-US');
const PAGE_SIZE = 10;
const checks: Issue[] = ['missing', 'duplicate', 'invalid-label'];
const navigation: { id: View; name: string; icon: IconName }[] = [
  { id: 'overview', name: 'Overview', icon: 'grid' },
  { id: 'profile', name: 'Data profile', icon: 'chart' },
  { id: 'explorer', name: 'Issue explorer', icon: 'table' },
  { id: 'cleaning', name: 'Clean & export', icon: 'spark' },
];
type IconName = 'grid' | 'upload' | 'download' | 'shield' | 'search' | 'table' | 'chart' | 'file' | 'spark' | 'check';
function Icon({ name }: { name: IconName }) {
  const paths = {
    grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    upload: 'M12 16V3 M7 8l5-5 5 5 M4 16v5h16v-5',
    download: 'M12 3v13 M7 11l5 5 5-5 M4 16v5h16v-5',
    shield: 'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z M9 12l2 2 4-4',
    search: 'M21 21l-6-6 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
    table: 'M3 4h18v16H3z M3 10h18 M9 10v10',
    chart: 'M3 3v18h18 M8 16v-5 M13 16V7 M18 16V4',
    file: 'M5 3h9l5 5v13H5z M14 3v6h5 M8 13h8 M8 17h8',
    spark: 'm12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z',
    check: 'm5 12 4 4L19 6',
  };
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = name; document.body.appendChild(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Dashboard() {
  const [dataset, setDataset] = useState<Dataset>(DEMO);
  const [filename, setFilename] = useState('demo_annotations.csv');
  const [isDemo, setIsDemo] = useState(true);
  const [label, setLabel] = useState('category');
  const [allowed, setAllowed] = useState('heritage, nature, urban');
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [view, setView] = useState<View>('overview');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [protect, setProtect] = useState(true);
  const [trim, setTrim] = useState(false);
  const [remove, setRemove] = useState<Issue[]>([...checks]);
  const [preview, setPreview] = useState(false);

  const rules = useMemo(() => ({ labelColumn: label, allowedLabels: allowed.split(',') }), [label, allowed]);
  const report = useMemo(() => auditDataset(dataset, rules), [dataset, rules]);
  const result = useMemo(() => cleanDataset(dataset, rules, { trim, remove }), [dataset, rules, trim, remove]);
  const activeReport = preview ? result.report : report;
  const visible = useMemo(() => activeReport.audited.filter(row => {
    const match = filter === 'all' || (filter === 'clean' && !row.issues.length) || (filter === 'issues' && row.issues.length > 0) || row.issues.includes(filter as Issue);
    return match && row.values.some(value => value.toLowerCase().includes(search.toLowerCase().trim()));
  }), [activeReport, filter, search]);
  const pages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const pageRows = visible.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const issues = dataset.rows.length - report.clean.length;
  function resetView() { setPage(1); setFilter('all'); setSearch(''); setPreview(false); setNotice(''); }
  function inspect(next: Filter) { resetView(); setFilter(next); setView('explorer'); }
  function loadDemo() {
    setDataset(DEMO); setFilename('demo_annotations.csv'); setIsDemo(true); setLabel('category');
    setAllowed('heritage, nature, urban'); setError(''); setRemove([...checks]); setTrim(false); resetView(); setView('overview');
  }
  async function load(file?: File) {
    if (!file || busy) return;
    setError(''); setBusy(true);
    try {
      if (!file.name.toLowerCase().endsWith('.csv')) throw new Error('Please select a .csv file.');
      if (file.size > MAX_BYTES) throw new Error('The maximum file size is 5 MB.');
      const parsed = parseCSV(await file.text());
      setDataset(parsed); setFilename(file.name); setIsDemo(false);
      setLabel(parsed.headers.find(h => /^(label|category|class|rating)$/i.test(h)) ?? '');
      setAllowed(''); setRemove([...checks]); setTrim(false); resetView(); setView('overview');
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to read file.'); }
    finally { setBusy(false); }
  }
  function onFile(e: ChangeEvent<HTMLInputElement>) { void load(e.target.files?.[0]); e.target.value = ''; }
  function onDrop(e: DragEvent<HTMLElement>) { e.preventDefault(); setDrag(false); void load(e.dataTransfer.files[0]); }
  function exportResult() {
    download(filename.replace(/\.csv$/i, '') + '_cleaned.csv', exportCSV(dataset.headers, result.dataset.rows, protect));
    setNotice('Export prepared: ' + fmt(result.dataset.rows.length) + ' rows. Your original dataset is unchanged.');
  }

  return <div className="shell">
    <a className="skip-link" href="#workspace">Skip to workspace</a>
    <aside className="sidebar">
      <button className="brand" onClick={() => setView('overview')} aria-label="DataLens overview"><span className="brandmark"><Icon name="chart" /></span><span>DataLens<span className="brand-sub">DATASET QUALITY STUDIO</span></span></button>
      <div className="workspace-label">YOUR WORKSPACE</div>
      <nav aria-label="Workspace">{navigation.map(item => <button key={item.id} aria-label={item.name} className={view === item.id ? 'nav-item active' : 'nav-item'} aria-current={view === item.id ? 'page' : undefined} onClick={() => setView(item.id)}><Icon name={item.icon} /><span>{item.name}</span>{item.id === 'explorer' && issues > 0 && <span className="nav-count">{issues}</span>}</button>)}</nav>
      <div className="side-bottom"><div className="privacy"><Icon name="shield" /><strong>Your data stays yours.</strong><p>Everything runs in your browser. No uploads. No accounts.</p></div><div className="sidebar-footer"><span className="avatar">DL</span><div>Personal workspace<small>Local session · v1.1</small></div></div></div>
    </aside>
    <main className="main" id="workspace" tabIndex={-1}>
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span><strong>{navigation.find(item => item.id === view)?.name}</strong></div><span className="local"><span className="status-dot" />All processing is local</span></header>
      <section className="intro"><div><div className="eyebrow">A LITTLE CLARITY FOR YOUR DATA</div><h1>{view === 'overview' ? 'Good models start with good data.' : view === 'profile' ? 'Get to know your dataset.' : view === 'explorer' ? 'Find the details that matter.' : 'A cleaner dataset. On your terms.'}</h1><p>{view === 'overview' ? 'Understand, validate, and prepare your next dataset — all in one place.' : view === 'profile' ? 'Explore completeness and define the labels your dataset should contain.' : view === 'explorer' ? 'Search every record and investigate the issues behind your quality score.' : 'Choose what to remove, preview the impact, then export your result.'}</p></div><button className="button secondary" disabled={busy} onClick={loadDemo}><Icon name="file" />Load demo</button></section>
      <div className="workflow" aria-label="Dataset workflow">
        <label className="file-trigger"><input className="native-file" type="file" accept=".csv,text/csv" aria-label="Import dataset" aria-describedby="import-help" disabled={busy} onChange={onFile} /><span className="step-icon"><Icon name="upload" /></span><span><strong>Import dataset</strong><small>{busy ? "Reading CSV…" : "Choose a CSV file"}</small></span></label>
        <button className={view !== 'cleaning' ? 'current' : ''} onClick={() => setView('profile')}><span className="step-icon"><Icon name="search" /></span><span><strong>Explore & validate</strong><small>{issues ? fmt(issues) + ' records to review' : 'All checks passed'}</small></span></button>
        <button className={view === 'cleaning' ? 'current' : ''} onClick={() => setView('cleaning')}><span className="step-icon"><Icon name="spark" /></span><span><strong>Clean & export</strong><small>Preview before downloading</small></span></button>
      </div>
      <section className={'upload ' + (drag ? 'drag' : '')} aria-label="Import dataset" aria-busy={busy} onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false); }} onDrop={onDrop}>
        <div className="upload-icon"><Icon name="file" /></div><div className="file-info"><strong>{filename} {isDemo && <span className="tag">DEMO</span>}</strong><span>{fmt(dataset.rows.length)} rows <b>·</b> {dataset.headers.length} columns <b>·</b> CSV</span></div><div className="upload-actions"><span>Drop a CSV to get started</span><label className="button secondary file-trigger"><input className="native-file" type="file" accept=".csv,text/csv" aria-label="Import CSV" aria-describedby="import-help" disabled={busy} onChange={onFile} /><Icon name="upload" />{busy ? 'Reading…' : 'Import CSV'}</label></div>

      </section>
      <p className="limits" id="import-help">UTF-8 CSV · Max 5 MB · {fmt(MAX_ROWS)} rows · {MAX_COLUMNS} columns · Session resets on refresh</p>
      {error && <div className="error" role="alert">{error} Your current dataset has been kept.</div>}
      {notice && <div className="notice" role="status">{notice}<button aria-label="Dismiss notification" onClick={() => setNotice('')}>×</button></div>}

      {view === 'overview' && <>
        <div className="section-title"><h2>Dataset at a glance</h2><span>Live audit <span className="status-dot" /></span></div>
        <section className="stats" aria-label="Audit summary">
          <button className="panel stat" onClick={() => inspect('all')}><span className="stat-label">Total records <Icon name="table" /></span><strong>{fmt(dataset.rows.length)}</strong><span>{dataset.headers.length} columns to explore</span></button>
          <button className="panel stat" onClick={() => inspect('clean')}><span className="stat-label">Clean records <Icon name="check" /></span><strong className="good">{fmt(report.clean.length)}</strong><span>Passing every enabled check</span></button>
          <button className="panel stat" onClick={() => inspect('issues')}><span className="stat-label">Needs attention <Icon name="search" /></span><strong className="warn">{fmt(issues)}</strong><span>Click to investigate records</span></button>
          <article className="panel stat score-card"><span className="stat-label">Quality score <Icon name="shield" /></span><strong>{report.quality.toFixed(1)}<small>%</small></strong><div className="track"><div className="bar" style={{ width: report.quality + '%' }} /></div><span>Clean records / total records</span></article>
        </section>
        <section className="overview-grid">
          <article className="panel health"><div className="panel-heading"><div><h2>Quality breakdown</h2><p>A clear picture of what needs your attention.</p></div><span className="tag">LIVE</span></div><div className="health-content"><div className="quality-ring" style={{ background: 'conic-gradient(var(--primary) ' + report.quality + '%, #e9edf3 0)' }}><div><strong>{report.quality.toFixed(1)}<small>%</small></strong><span>records clean</span></div></div><div className="quality-legend"><div><i className="status-dot" /><span>Ready for the next step</span><strong>{report.clean.length}</strong></div><div><i className="status-dot amber" /><span>Needs a closer look</span><strong>{issues}</strong></div><p>Checks cover missing values, duplicate rows, and your label rules.</p></div></div></article>
          <article className="panel attention"><div className="panel-heading"><div><h2>Your next steps</h2><p>Small fixes. Better foundations.</p></div><Icon name="spark" /></div>{checks.map(issue => <button className="issue-action" key={issue} onClick={() => inspect(issue)}><span className={'issue-symbol ' + issue}><Icon name={issue === 'missing' ? 'table' : issue === 'duplicate' ? 'file' : 'shield'} /></span><span><strong>{names[issue]}</strong><small>{issue === 'invalid-label' && (!label || !allowed.trim()) ? 'Set allowed labels to enable this check' : report.counts[issue] ? 'Review affected records' : 'No issues detected'}</small></span><b>{report.counts[issue]}</b></button>)}<p className="muted">A record can have more than one issue.</p></article>
        </section>
        <div className="next-banner"><span className="upload-icon"><Icon name="spark" /></span><div><h2>Turn insights into a cleaner dataset.</h2><p>Customize your cleaning steps and see exactly what will change.</p></div><button className="button primary" onClick={() => setView('cleaning')}>Prepare dataset</button></div>
      </>}

      {view === 'profile' && <section className="profile-grid">
        <article className="panel profile"><div className="panel-heading"><div><h2>Column completeness</h2><p>Non-empty values in each column.</p></div><span className="tag">{dataset.headers.length} COLUMNS</span></div><div className="column-list">{report.columns.map(c => <div key={c.name}><div className="column-meta"><strong title={c.name}>{c.name}</strong><span>{c.unique} unique · {c.missing} missing</span><b>{c.completeness.toFixed(1)}%</b></div><div className="track"><div style={{ width: c.completeness + '%' }} className={c.missing ? 'bar amber' : 'bar'} /></div></div>)}</div></article>
        <article className="panel profile"><div className="panel-heading"><div><h2>Label distribution</h2><p>Define valid labels. Results update as you type.</p></div><Icon name="chart" /></div><div className="rules"><label htmlFor="label">Label column</label><select id="label" value={label} onChange={e => { setLabel(e.target.value); setAllowed(''); setPage(1); setNotice(''); }}><option value="">None</option>{dataset.headers.map(h => <option key={h}>{h}</option>)}</select><label htmlFor="allowed">Allowed labels <span>(optional)</span></label><input id="allowed" value={allowed} disabled={!label} onChange={e => { setAllowed(e.target.value); setPage(1); setNotice(''); }} placeholder="e.g. heritage, nature, urban" aria-describedby="label-help" /><small id="label-help">Comma-separated and case-sensitive. Empty disables label validation.</small></div><div className="distribution">{report.distribution.length ? report.distribution.slice(0, 8).map((d, i) => <div className="dist" key={d.label}><span title={d.label}>{d.label}</span><div className="track"><div className={'bar color-' + i % 4} style={{ width: d.count / dataset.rows.length * 100 + '%' }} /></div><b>{d.count}</b></div>) : <p className="muted">Select a populated label column to see its distribution.</p>}{report.distribution.length > 8 && <small>Top 8 of {report.distribution.length} labels.</small>}</div><button className="button secondary rule-review" onClick={() => inspect('invalid-label')}>Review {report.counts['invalid-label']} invalid labels</button></article>
      </section>}

      {view === 'cleaning' && <section className="clean-grid">
        <article className="panel profile"><div className="panel-heading"><div><h2>Cleaning recipe</h2><p>Changes apply to your export. The source stays intact.</p></div><Icon name="spark" /></div>{checks.map(issue => <label className="recipe" key={issue}><input type="checkbox" checked={remove.includes(issue)} onChange={e => { setRemove(e.target.checked ? [...remove, issue] : remove.filter(i => i !== issue)); setNotice(''); }} /><span><strong>Remove {names[issue].toLowerCase()}</strong><small>{report.counts[issue]} affected rows{issue === 'duplicate' ? ' · keeps the first occurrence' : ''}</small></span></label>)}<label className="recipe"><input type="checkbox" checked={trim} onChange={e => { setTrim(e.target.checked); setNotice(''); }} /><span><strong>Trim surrounding whitespace</strong><small>Keep the content and remove extra spaces at the edges.</small></span></label><button className="text-button" onClick={() => { setRemove([...checks]); setTrim(false); setNotice(''); }}>Reset recipe</button></article>
        <article className="panel profile impact"><div className="panel-heading"><div><h2>Export preview</h2><p>Calculated from your current recipe.</p></div><span className="tag">LIVE</span></div><div className="impact-numbers"><div><span>Original rows</span><strong>{fmt(dataset.rows.length)}</strong></div><span className="impact-divider">/</span><div><span>Export rows</span><strong className="good">{fmt(result.dataset.rows.length)}</strong></div></div><div className="impact-line"><span>Rows removed</span><strong>{result.removed}</strong></div><div className="impact-line"><span>Cells trimmed</span><strong>{result.trimmedCells}</strong></div><div className="impact-line"><span>Remaining flagged rows</span><strong>{result.dataset.rows.length - result.report.clean.length}</strong></div><p className="muted">Overlapping issues count as one removed row. Unselected checks may leave issues in the export.</p><label className="check"><input type="checkbox" checked={protect} onChange={e => { setProtect(e.target.checked); setNotice(''); }} />Spreadsheet-safe export</label><p className="export-note">Prefixes potential formulas with an apostrophe. Disable when exact values are needed for machine processing.</p><div className="export-actions"><button className="button secondary" onClick={() => { resetView(); setPreview(true); setView('explorer'); }}>Inspect result</button><button className="button primary" disabled={!result.dataset.rows.length} onClick={exportResult}><Icon name="download" />Export CSV</button></div>{!result.dataset.rows.length && <p className="warn">No rows remain. Adjust your recipe before exporting.</p>}</article>
      </section>}

      {view === 'explorer' && <section className="panel explorer">
        <div className="panel-heading"><div><h2>Record explorer</h2><p>{preview ? 'Preview of the current cleaning recipe. Row numbers refer to the result.' : 'Original dataset. Filter and search to take a closer look.'}</p></div><div className="segmented" aria-label="Dataset version"><button aria-pressed={!preview} className={!preview ? 'selected' : ''} onClick={() => { resetView(); }}>Original</button><button aria-pressed={preview} className={preview ? 'selected' : ''} onClick={() => { resetView(); setPreview(true); }}>Cleaned preview</button></div></div>
        <div className="issue-counts">{checks.map(issue => <button key={issue} aria-pressed={filter === issue} className={'issue-chip ' + (filter === issue ? 'selected' : '')} onClick={() => { setFilter(filter === issue ? 'all' : issue); setPage(1); }}>{names[issue]}<b>{activeReport.counts[issue]}</b></button>)}</div>
        <div className="toolbar"><div className="search"><Icon name="search" /><input aria-label="Search records" placeholder="Search across all columns…" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} /></div><select aria-label="Filter records" value={filter} onChange={e => { setFilter(e.target.value as Filter); setPage(1); }}><option value="all">All records</option><option value="issues">Flagged records</option><option value="clean">Clean records</option>{checks.map(issue => <option key={issue} value={issue}>{names[issue]}</option>)}</select>{(search || filter !== 'all') && <button className="text-button" onClick={() => { setSearch(''); setFilter('all'); setPage(1); }}>Clear filters</button>}</div>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Scrollable dataset records"><table><caption className="sr-only">{preview ? 'Cleaned preview' : 'Original dataset'} records with audit results</caption><thead><tr><th scope="col">#</th>{dataset.headers.map(h => <th scope="col" key={h}>{h}</th>)}<th scope="col">Audit status</th></tr></thead><tbody>{pageRows.map(r => <tr key={r.index}><td className="rownum">{r.index}</td>{r.values.map((v, i) => <td key={i} title={v}>{v.trim() ? <span className="cell-value">{v}</span> : <span className="empty-cell">Empty</span>}</td>)}<td><div className="badges">{r.issues.length ? r.issues.map(issue => <span className={'pill ' + issue} key={issue} title={issue === 'missing' ? r.missingColumns.join(', ') : names[issue]}>{names[issue]}</span>) : <span className="pill clean">✓ Clean</span>}</div></td></tr>)}</tbody></table>{!pageRows.length && <div className="empty-state"><Icon name="search" /><h3>{preview && !result.dataset.rows.length ? 'Your recipe removes every row' : 'No matching records'}</h3><p>{preview && !result.dataset.rows.length ? 'Return to Clean & export and adjust your recipe.' : 'Try a different search or clear the active filters.'}</p><button className="button secondary" onClick={() => { if (preview && !result.dataset.rows.length) setView('cleaning'); else { setSearch(''); setFilter('all'); setPage(1); } }}>{preview && !result.dataset.rows.length ? 'Adjust recipe' : 'Clear filters'}</button></div>}</div>
        <div className="table-footer"><span>{visible.length ? fmt((current - 1) * PAGE_SIZE + 1) : 0}–{fmt(Math.min(current * PAGE_SIZE, visible.length))} of {fmt(visible.length)} records</span><div className="pagination"><button disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button><span>{current} / {pages}</span><button disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button></div></div>
      </section>}
      <footer><span><Icon name="shield" />Private by design. Built for better data.</span><span>Rule-based audit · No model inference</span></footer>
    </main>
  </div>;
}

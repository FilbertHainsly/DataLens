import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCSV,auditDataset,exportCSV} from '../lib/audit.ts';

test('CSV handles BOM, CRLF, embedded commas, escaped quotes and newlines',()=>{
  assert.deepEqual(parseCSV('\uFEFFid,caption\r\n1,"hello, ""world""\nagain"\r\n2,plain\r\n'),{headers:['id','caption'],rows:[['1','hello, "world"\nagain'],['2','plain']]});
});
test('rejects malformed, empty and ambiguous files',()=>{
  for (const csv of ['', 'a,b\n', 'a,a\n1,2', 'a,b\n1', 'a,b\n1,"oops','a,b\n1,"x"z','a,\n1,2']) assert.throws(()=>parseCSV(csv));
});
test('tracks overlaps without double-counting affected rows',()=>{
  const data = parseCSV('id,label,note\n1,ok,hello\n2,bad,\n2,bad,\n3,ok,world');
  const a = auditDataset(data,{labelColumn:'label',allowedLabels:['ok']});
  assert.deepEqual(a.counts,{missing:2,duplicate:1,'invalid-label':2});
  assert.equal(a.quality,50); assert.equal(a.clean.length,2); assert.equal(a.missingCells,2);
  assert.deepEqual(a.audited[2].issues,['missing','duplicate','invalid-label']);
});
test('label validation is optional and case-sensitive; blanks are missing',()=>{
  const data=parseCSV('label\nSAFE\nsafe\n""');
  assert.equal(auditDataset(data,{labelColumn:'label',allowedLabels:[]}).counts['invalid-label'],0);
  const result=auditDataset(data,{labelColumn:'label',allowedLabels:['SAFE']});
  assert.equal(result.counts['invalid-label'],1); assert.equal(result.counts.missing,1);
});
test('duplicates preserve first row; normalize surrounding whitespace',()=>{
  const data=parseCSV('a,b\n1, hello\n1,hello');
  assert.equal(auditDataset(data,{labelColumn:'',allowedLabels:[]}).clean.length,1);
});
test('export escapes quotes, commas, line breaks and spreadsheet formulas',()=>{
  const rows=[['=1+1','a,"b"\nc'],['  @SUM(1)','normal']];
  const safe=parseCSV(exportCSV(['x','y'],rows));
  assert.equal(safe.rows[0][0],"'=1+1"); assert.equal(safe.rows[0][1],rows[0][1]);
  assert.deepEqual(parseCSV(exportCSV(['x','y'],rows,false)).rows,rows);
});

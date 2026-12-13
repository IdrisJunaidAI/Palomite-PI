import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import ts from 'typescript';
import { z } from 'zod';

async function compile(path) {
  const source = await readFile(path, 'utf8');
  return ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
}
async function load(path, imports = {}) {
  const exports = {};
  new Function('exports','require',await compile(path))(exports, name => {
    assert.ok(name in imports, name);
    return imports[name];
  });
  return exports;
}
const security = await load('lib/request-security.ts');
test('workspace writes require a same origin browser request and custom header', () => {
  const check = headers => security.guardWrite(new Request('https://example.org/api/records',{method:'POST',headers}));
  const valid = {'x-palomite-request':'workspace',origin:'https://example.org'};
  assert.equal(check(valid),undefined);
  assert.equal(check({}).status,403);
  assert.equal(check({...valid,origin:'https://elsewhere.example'}).status,403);
  assert.equal(check({...valid,'sec-fetch-site':'cross-site'}).status,403);
});
test('export preserves text and neutralizes formulas',async()=>{
  const {csvCell}=await load('lib/csv.ts');
  assert.equal(csvCell(' =1+2'),'"\' =1+2"');
  assert.equal(csvCell('a"b'),'"a""b"');
});
test('records, reference budgets, layout files and downloads respect account boundaries',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  for(const file of (await readdir('drizzle')).filter(f=>f.endsWith('.sql')).sort()) db.exec(await readFile('drizzle/'+file,'utf8'));
  const id='a'.repeat(64);
  db.prepare("INSERT INTO layout_documents (id,filename,mime,extracted_text,record_count,actor,created_at) VALUES (?,'a.pdf','application/pdf','',1,'one','now')").run(id);
  let user='one';
  const env={PALOMITE_OWNER_EMAIL:'one@example.org',BUCKET:{get:async()=>({body:'test'})},DB:{
    prepare:sql=>({bind:(...values)=>({
      first:()=>db.prepare(sql).get(...values),
      all:()=>({results:db.prepare(sql).all(...values)}),
      run:()=>({meta:{last_row_id:Number(db.prepare(sql).run(...values).lastInsertRowid)}})
    })})
  }};
  const imports={'cloudflare:workers':{env},'next/headers':{headers:async()=>({get:key=>key.endsWith('email')?user+'@example.org':user})},'@/lib/request-security':security,'@/lib/source-data.json':{default:{dental:[1],layout:[]}},zod:{z}};
  const records=await load('app/api/records/route.ts',imports);
  const files=await load('app/api/layout-documents/route.ts',imports);
  const list=()=>files.GET(new Request('https://example.org/api/layout-documents'));
  const download=()=>files.GET(new Request('https://example.org/api/layout-documents?id='+id));
  const saved=await records.POST(new Request('https://example.org/api/records',{method:'POST',headers:{'x-palomite-request':'workspace'},body:JSON.stringify({entity:'dental',kind:'expense',title:'Sample'})}));
  assert.equal(saved.status,201);
  assert.equal((await (await records.GET()).json()).records.length,1);
  assert.equal((await (await records.GET()).json()).source.dental.length,1);
  assert.equal((await download()).status,200);
  assert.equal((await (await list()).json()).documents.length,1);
  user='two';
  const response=await records.GET();
  assert.equal(response.headers.get('cache-control'),'private, no-store');
  assert.deepEqual(await response.json(),{records:[],source:{dental:[],welby:[],layout:[]}});
  assert.equal((await download()).status,404);
  assert.equal((await (await list()).json()).documents.length,0);
  user=null;
  assert.equal((await records.GET()).status,401);
  assert.equal((await download()).status,401);
});

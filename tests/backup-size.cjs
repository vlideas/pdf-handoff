const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 try{
 const p=await b.newPage({acceptDownloads:true});await p.route('https://t.vlideas.com/**',r=>r.abort());
 await p.goto(process.env.PDF_TEST_URL||'http://127.0.0.1:18765');p.on('dialog',d=>d.accept());
 const data={versions:Array.from({length:200},(_,i)=>({sha256:i.toString(16).padStart(64,'0'),name:'synthetic-'+i+'.pdf',label:'Version '+i,checks:Array.from({length:40},()=>({item:'Reading order review',decision:'Needs review',note:'Synthetic review note. '.repeat(5),reviewer:''}))}))};
 assert.ok(Buffer.byteLength(JSON.stringify(data))<2e6);
 await p.evaluate(x=>localStorage.setItem('pdf-handoff-v1',JSON.stringify(x)),data);await p.reload();
 const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#export').click()]);
 const backup=fs.readFileSync(await download.path());assert.ok(backup.length>2e6);
 assert.deepEqual(JSON.parse(backup),data);
 await p.evaluate(()=>localStorage.removeItem('pdf-handoff-v1'));await p.reload();
 await p.locator('#import').setInputFiles({name:'synthetic-backup.json',mimeType:'application/json',buffer:backup});
 if(process.env.EXPECT_UNPATCHED==='1'){
  await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('Backup exceeds 2 MB'));
  assert.equal(await p.evaluate(()=>localStorage.getItem('pdf-handoff-v1')),null);
  console.log('PASS negative: own valid 2141202-byte export rejected, no restoration');return;
 }
 await p.waitForFunction(()=>document.querySelector('#fingerprint').textContent.includes('Backup restored'));
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('pdf-handoff-v1'))),data);
 console.log('PASS own >2 MB export restores all 200 versions and 8000 checks');
 await p.reload();assert.doesNotMatch(await p.locator('#status').innerText(),/could not be read/);
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('pdf-handoff-v1'))),data);
 console.log('PASS restored register remains readable on reload');
 const dir=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'pdf-backup-size-'));
 try {
  const oversized=require('node:path').join(dir,'oversized.json');
  fs.writeFileSync(oversized,Buffer.alloc(50*1024*1024+1,32));
  await p.locator('#import').setInputFiles(oversized);
 } finally { fs.rmSync(dir,{recursive:true,force:true}); }
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('Backup exceeds 50 MB'));
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('pdf-handoff-v1'))),data);
 console.log('PASS >50 MB backup rejected before parsing; previous register preserved');
 // The larger read allowance is not a storage-capacity promise. A genuine quota
 // failure must preserve the previous saved register and its portable backup.
 const overQuota={versions:[{sha256:'f'.repeat(64),name:'synthetic-over-quota.pdf',label:'Synthetic quota case',checks:[{item:'Synthetic',decision:'Needs review',note:'x'.repeat(8*1024*1024),reviewer:''}]}]};
 await p.locator('#import').setInputFiles({name:'over-quota.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(overQuota))});
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('Save failed: browser storage unavailable or full'));
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('pdf-handoff-v1'))),data);
 const [afterFailure]=await Promise.all([p.waitForEvent('download'),p.locator('#export').click()]);
 assert.deepEqual(JSON.parse(fs.readFileSync(await afterFailure.path(),'utf8')),data);
 await p.reload();assert.doesNotMatch(await p.locator('#status').innerText(),/could not be read/);
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('pdf-handoff-v1'))),data);
 console.log('PASS real Chromium storage quota failure preserves saved data, export and reload');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});

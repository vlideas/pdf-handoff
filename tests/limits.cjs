const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 try{
 const p=await b.newPage({acceptDownloads:true});await p.route('https://t.vlideas.com/**',r=>r.abort());
 const url=process.env.PDF_TEST_URL||'http://127.0.0.1:18765',negative=process.env.EXPECT_UNPATCHED==='1';
 await p.goto(url);p.on('dialog',d=>d.accept());
 const fixture=path.resolve(__dirname,'../site/fixtures/sample-a.pdf');
 const sha=require('node:crypto').createHash('sha256').update(fs.readFileSync(fixture)).digest('hex');
 const register={versions:Array.from({length:200},(_,i)=>({name:'synthetic-'+i+'.pdf',sha256:i.toString(16).padStart(64,'0'),label:'Synthetic '+i,checks:[]}))};
 await p.evaluate(x=>localStorage.setItem('pdf-handoff-v1',JSON.stringify(x)),register);await p.reload();
 await p.locator('#file').setInputFiles(fixture);
 await p.waitForFunction(()=>/SHA-256|maximum|limit/i.test(document.querySelector('#fingerprint').textContent+' '+document.querySelector('#status').textContent));
 if(negative){
  await p.locator('#save').click();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('pdf-handoff-v1')).versions.length),201);
  await p.reload();assert.match(await p.locator('#status').innerText(),/could not be read/);
  console.log('PASS negative: save created 201 versions and next reload rejected its own data');return;
 }
 assert.equal(await p.locator('#save').isDisabled(),true);
 assert.match(await p.locator('#status').innerText(),/200/);
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('pdf-handoff-v1'))),register);
 const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#export').click()]);
 assert.deepEqual(JSON.parse(fs.readFileSync(await download.path(),'utf8')),register);
 console.log('PASS version limit preserves 200 records and restorable JSON export');
 // At capacity, an existing version can still be opened and saved.
 register.versions[0].sha256=sha;await p.evaluate(x=>localStorage.setItem('pdf-handoff-v1',JSON.stringify(x)),register);await p.reload();
 await p.locator('#file').setInputFiles(fixture);await p.waitForFunction(()=>document.querySelector('#fingerprint').textContent.startsWith('SHA-256'));
 await p.locator('#version').fill('Edited at capacity');await p.locator('#save').click();
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('pdf-handoff-v1')).versions.length),200);
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('pdf-handoff-v1')).versions.at(-1).label),'Edited at capacity');
 console.log('PASS existing version remains editable at capacity');
 // Add is bounded at 200; no persisted record becomes unreadable on reload.
 await p.evaluate(()=>{for(let i=document.querySelectorAll('#rows tr').length;i<200;i++)document.querySelector('#add').click();});
 assert.equal(await p.locator('#rows tr').count(),200);await p.locator('#add').click();
 assert.equal(await p.locator('#rows tr').count(),200);assert.match(await p.locator('#status').innerText(),/200/);
 await p.locator('#saveChecks').click();await p.reload();assert.doesNotMatch(await p.locator('#status').innerText(),/could not be read/);
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('pdf-handoff-v1')).versions.at(-1).checks.length),200);
 console.log('PASS checklist limit preserves a readable register on reload');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});

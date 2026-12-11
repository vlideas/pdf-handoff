const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const url=process.env.PDF_TEST_URL||'http://127.0.0.1:18765';
const unpatched=process.env.EXPECT_UNPATCHED==='1';
const backup={versions:[{name:'restored.pdf',sha256:'a'.repeat(64),label:'Restored backup',checks:[]}]};
const fixture=path.resolve(__dirname,'../site/fixtures/sample-a.pdf');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 try {
  async function scenario(name,run){
   const context=await browser.newContext({acceptDownloads:true});
   const page=await context.newPage();
   let blocked=0;
   await page.route('https://t.vlideas.com/**',r=>{blocked++;return r.abort();});
   try{
    await page.goto(url);
    await page.evaluate(()=>{
     const digest=crypto.subtle.digest.bind(crypto.subtle);
     crypto.subtle.digest=(...args)=>new Promise((resolve,reject)=>{
      window.releaseDigest=async(fail=false)=>{
       if(fail)reject(Error('synthetic late digest failure'));
       else resolve(await digest(...args));
       await new Promise(r=>setTimeout(r,0));
      };
     });
    });
    await page.locator('#file').setInputFiles(fixture);
    await page.waitForFunction(()=>typeof window.releaseDigest==='function');
    await run(page);
    console.log('PASS '+name+' (tracker requests blocked: '+blocked+')');
   }finally{await context.close();}
  }
  async function importData(page,data=JSON.stringify(backup),accept=true){
   page.once('dialog',d=>accept?d.accept():d.dismiss());
   await page.locator('#import').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(data)});
  }
  async function restore(page){
   await importData(page);
   await page.waitForFunction(()=>document.querySelector('#fingerprint').textContent.startsWith('Backup restored'));
  }
  async function exported(page){
   const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#export').click()]);
   return JSON.parse(fs.readFileSync(await download.path(),'utf8'));
  }
  async function unchangedRestore(page){
   assert.match(await page.locator('#fingerprint').innerText(),/^Backup restored/);
   assert.equal(await page.locator('#save').isDisabled(),true);
   assert.equal(await page.locator('#saveChecks').isDisabled(),true);
   assert.equal(await page.locator('#file').inputValue(),'');
   assert.equal(await page.locator('#version').inputValue(),'');
   assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('pdf-handoff-v1'))),backup);
  }
  await scenario(unpatched?'public negative control reproduces pending PDF in export':'successful restore invalidates pending digest and preserves export',async page=>{
   await restore(page);
   await page.evaluate(()=>window.releaseDigest());
   if(unpatched){
    assert.match(await page.locator('#fingerprint').innerText(),/^SHA-256/);
    assert.equal(await page.locator('#save').isDisabled(),false);
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('pdf-handoff-v1'))),backup);
    const data=await exported(page);
    assert.equal(data.versions.length,2);
    assert.equal(data.versions[0].name,'restored.pdf');
    assert.equal(data.versions[1].name,'sample-a.pdf');
   }else{
    await unchangedRestore(page);
    assert.deepEqual(await exported(page),backup,'export must contain restored backup only');
   }
  });
  await scenario(unpatched?'public negative control reproduces stale error message':'late digest failure cannot change restored state or status',async page=>{
   await restore(page);
   const status=await page.locator('#status').innerText();
   await page.evaluate(()=>window.releaseDigest(true));
   await unchangedRestore(page);
   if(unpatched)assert.equal(await page.locator('#status').innerText(),'synthetic late digest failure');
   else assert.equal(await page.locator('#status').innerText(),status);
   assert.deepEqual(await exported(page),backup);
  });
  if(!unpatched){
   for(const kind of ['cancelled','invalid JSON','invalid schema','failed persistence']){
    await scenario(kind+' import does not invalidate pending PDF',async page=>{
     if(kind==='failed persistence')await page.evaluate(()=>{
      Storage.prototype.setItem=function(){throw Error('synthetic full storage');};
     });
     if(kind==='cancelled'){
      const dismissed=page.waitForEvent('dialog').then(d=>d.dismiss());
      await page.locator('#import').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
      await dismissed;
      await page.evaluate(()=>new Promise(r=>setTimeout(r,0)));
     }else{
      await importData(page,kind==='invalid JSON'?'not JSON':kind==='invalid schema'?'{"versions":[{}]}':JSON.stringify(backup));
      await page.waitForFunction(()=>/Import rejected|Save failed/.test(document.querySelector('#status').textContent));
     }
     assert.equal(await page.evaluate(()=>localStorage.getItem('pdf-handoff-v1')),null);
     await page.evaluate(()=>window.releaseDigest());
     assert.match(await page.locator('#fingerprint').innerText(),/^SHA-256/);
     assert.equal(await page.locator('#save').isDisabled(),false);
     assert.equal(await page.locator('#saveChecks').isDisabled(),false);
     const data=await exported(page);
     assert.equal(data.versions.length,1);
     assert.equal(data.versions[0].name,'sample-a.pdf');
    });
   }
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});

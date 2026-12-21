// Requires Playwright and a working Chromium installation.
const { chromium }=require("playwright"), assert=require("node:assert/strict"),http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".csv":"text/csv"};
const server=http.createServer((req,res)=>{
 const reqPath=new URL(req.url,"http://localhost").pathname;
 const name=reqPath==="/"?"index.html":reqPath.slice(1);
 if(!["index.html","core.js","app.js","style.css"].includes(name)){res.writeHead(404);res.end();return;}
 res.writeHead(200,{"Content-Type":types[path.extname(name)]+"; charset=utf-8"});res.end(fs.readFileSync(path.join(root,name)));
});
(async()=>{
 let b;
 try{
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const opts={headless:true};if(process.env.CHROMIUM_PATH)opts.executablePath=process.env.CHROMIUM_PATH;
  b=await chromium.launch(opts);
  const page=await b.newPage({viewport:{width:1440,height:900}}),errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto("http://127.0.0.1:"+server.address().port);
  assert.match(await page.locator("#scope").textContent(),/21 valid/);
  await page.locator("#mode-toggle").click();assert.match(await page.locator("#scope").textContent(),/0 valid/);
  await page.locator("#new-record").click();
  const values={name:"QA Line",date:"2026-01-01",shift:"Day",product:"Test Part",planned:"60",stop:"0",cycle:"1",total:"3600",good:"3600"};
  for(const [k,v] of Object.entries(values))await page.locator('[name="'+k+'"]').fill(v);
  await page.getByRole("button",{name:"Save record"}).click();assert.equal(await page.locator(".kpi.main .value").textContent(),"100.00%");
  await page.reload();assert.match(await page.locator("#record-body").textContent(),/QA Line/);
  await page.getByRole("button",{name:"Edit",exact:true}).click();await page.locator('[name="good"]').fill("1800");await page.getByRole("button",{name:"Save record"}).click();assert.equal(await page.locator(".kpi.main .value").textContent(),"50.00%");
  await page.locator("#file").setInputFiles(path.join(root,"sample-shifts.csv"));await page.waitForFunction(()=>document.querySelector("#scope").textContent.includes("22 valid"));
  await page.locator("#line-filter").selectOption("QA Line");assert.equal(await page.locator(".kpi.main .value").textContent(),"50.00%");
  const [download]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Export selected"}).click()]);assert.match(download.suggestedFilename(),/\.csv$/);
  await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth),false);
  page.on("dialog",d=>d.accept());await page.getByRole("button",{name:"Delete",exact:true}).click();assert.doesNotMatch(await page.locator("#record-body").textContent(),/QA Line/);
  assert.deepEqual(errors,[]);console.log("Browser smoke test passed.");
 }catch(e){console.error(e);process.exitCode=1;}finally{if(b)await b.close();server.close();}
})();

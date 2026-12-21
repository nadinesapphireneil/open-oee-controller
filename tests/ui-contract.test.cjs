const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,"..",n),"utf8"),html=read("index.html"),js=read("app.js"),core=require("../core.js");
test("all referenced DOM ids exist and ids are unique",()=>{const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);for(const m of js.matchAll(/\$\("([^"]+)"\)/g))assert.ok(ids.includes(m[1]),m[1]);});
test("all engine form fields are present",()=>{for(const field of core.fields)assert.ok(html.includes('name="'+field+'"'),field);});
test("core loaded before app, assets present",()=>{assert.ok(html.indexOf('src="core.js"')<html.indexOf('src="app.js"'));assert.ok(read("style.css").length>1000);assert.ok(js.length>1000);});
test("sample CSV parses and contains valid records",()=>{const records=core.parseCSV(read("sample-shifts.csv"));assert.equal(records.length,21);assert.equal(core.aggregate(records).flagged,0);});

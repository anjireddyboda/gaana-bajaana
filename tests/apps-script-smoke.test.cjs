const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('apps-script/Code.gs','utf8');
test('Apps Script parses; public handlers never query or write personal records',()=>{
 const c=vm.createContext({HtmlService:{createHtmlOutput:x=>x},ContentService:{MimeType:{JSON:'json'},createTextOutput:x=>({setMimeType:()=>JSON.parse(x)})}});
 vm.runInContext(src,c);
 assert.match(c.doGet({parameter:{id:'secret'}}),/authorized event staff/);
 assert.equal(c.doPost({parameter:{id:'secret'}}).status,'disabled');
 assert.equal(c.escape_('<img>'), '&lt;img&gt;');
 assert.doesNotMatch(src,/\b(?:ATTENDEE_PIN|ORGANIZER_PIN)\b/);
});
test('Firestore helper attaches OAuth and rejects unsuccessful status',()=>{
 let call;
 const c=vm.createContext({ScriptApp:{getOAuthToken:()=> 'mock-token'},UrlFetchApp:{fetch:(url,opts)=>{call={url,opts};return {getResponseCode:()=>403,getContentText:()=> '{}'};}}});
 vm.runInContext(src,c);
 assert.throws(()=>c.db_({project:'test'},'registrations','post',{}),/HTTP 403/);
 assert.equal(call.opts.headers.Authorization,'Bearer mock-token');
});

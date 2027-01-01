const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),cp=require('node:child_process');
test('all page scripts parse and no shared credential definitions remain',()=>{
 for(const page of ['index.html','admin.html','checkin.html','privacy.html']){
  const html=fs.readFileSync(page,'utf8');
  assert.doesNotMatch(html,/const\s+(?:ADMIN_PASSWORD|ORG_PIN)\s*=/);
  for(const item of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)){if(item[1].trim())new vm.Script(item[1]);}
 }
});
test('HTML, URL, JavaScript argument, and CSV safety helpers',()=>{
 const c=vm.createContext({URL,location:{href:'https://gaanabajaana.vercel.app/',origin:'https://gaanabajaana.vercel.app',protocol:'https:'}});
 vm.runInContext(fs.readFileSync('security.js','utf8'),c);
 assert.equal(c.escapeHTML('<img onerror="x">'),'&lt;img onerror=&quot;x&quot;&gt;');
 assert.equal(c.safeURL('javascript:alert(1)'),'');
 assert.equal(c.safeURL('https://other.example',{hosts:['www.google.com']}),'');
 assert.equal(c.safeURL('"https://www.google.com/maps/embed"',{hosts:['www.google.com']}),'https://www.google.com/maps/embed');
 assert.equal(c.csvCell('=1+1'),'"\'=1+1"');
 assert.equal(c.csvCell('a"b'),'"a""b"');
 assert.equal(c.jsArg('x\'"><'), '&quot;x&#39;\\&quot;&gt;&lt;&quot;');
});
test('check-in transaction rejects unverified, wrong-edition, duplicate, closed and failed writes',async()=>{
 const script=fs.readFileSync('checkin.html','utf8');
 const source=script.slice(script.indexOf('async function doCheckIn(regId)'),script.indexOf('function fsToObj'));
 for(const [reg,event,fail,expected] of [
  [{name:'T',paymentStatus:'Pending',editionNumber:8},{editionNumber:8,checkInEnabled:true},false,'Payment is not verified'],
  [{name:'T',paymentStatus:'Verified',editionNumber:7},{editionNumber:8,checkInEnabled:true},false,'Wrong event edition'],
  [{name:'T',paymentStatus:'Verified',editionNumber:8,attended:true},{editionNumber:8,checkInEnabled:true},false,'Already checked in'],
  [{name:'T',paymentStatus:'Verified',editionNumber:8},{editionNumber:8,checkInEnabled:false},false,'Check-in is closed'],
  [{name:'T',paymentStatus:'Verified',editionNumber:8},{editionNumber:8,checkInEnabled:true},true,null],
  [{name:'T',paymentStatus:'Verified',editionNumber:8},{editionNumber:8,checkInEnabled:true},false,'WELCOME!']
 ]){
  let cards=[],writes=[];
  const db={collection:n=>({doc:id=>({n,id})}),runTransaction:async cb=>{const result=await cb({get:async ref=>({exists:true,data:()=>ref.n==='registrations'?reg:ref.n==='config'?event:{count:5}}),update:(...args)=>writes.push(args),set:(...args)=>writes.push(args)});if(fail)throw Error('write failed');return result;}};
  const c=vm.createContext({db,activeEdition:8,navigator:{onLine:true},auth:{currentUser:{uid:'staff'}},firebase:{firestore:{FieldValue:{serverTimestamp:()=>0}}},document:{getElementById:()=>({})},showCard:(...args)=>cards.push(args),speak(){},setSt(){},buildWelcome:()=>'',setTimeout(){},checkins:0});
  vm.runInContext(source,c);
  if(fail){await assert.rejects(c.doCheckIn('GB8-123'));assert.equal(cards.length,0);}
  else{await c.doCheckIn('GB8-123');assert.equal(cards[0][3],expected);assert.equal(writes.length,expected==='WELCOME!'?2:0);}
 }
});

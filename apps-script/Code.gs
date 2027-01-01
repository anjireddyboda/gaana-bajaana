/* Trusted, installable spreadsheet form trigger. No visitor-facing data API. */
const COL = Object.freeze({email:2,name:3,whatsapp:4,age:5,gender:6,favSong:7,profession:8,birthday:9,transactionPhoto:10,utr:11,paymentMethod:12,regId:14,attendance:15});
function settings_(){
  const p=PropertiesService.getScriptProperties();
  const c={project:p.getProperty('GB_FIREBASE_PROJECT'),sheetId:p.getProperty('GB_SHEET_ID'),sheetName:p.getProperty('GB_SHEET_NAME')};
  if(!c.project||!c.sheetId||!c.sheetName||!/^[a-z0-9-]+$/.test(c.project)) throw Error('Set GB_FIREBASE_PROJECT, GB_SHEET_ID and GB_SHEET_NAME in Script Properties.');
  return c;
}
function db_ (cfg,path,method,body,allowed){
  const url='https://firestore.googleapis.com/v1/projects/'+cfg.project+'/databases/(default)/documents'+(path.startsWith(':')?'':'/')+path;
  const options={method:method||'get',headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()},muteHttpExceptions:true};
  if(body){options.contentType='application/json';options.payload=JSON.stringify(body);}
  const r=UrlFetchApp.fetch(url,options), status=r.getResponseCode();
  if(!(allowed||[200]).includes(status)) throw Error('Firestore request failed (HTTP '+status+').');
  return {status,data:JSON.parse(r.getContentText()||'{}')};
}
function field_(d,k){const v=(d.fields||{})[k]||{};return v.stringValue??v.integerValue??v.booleanValue??'';}
function event_(cfg){
  const d=db_(cfg,'config/event').data;
  const n=Number(field_(d,'editionNumber'));
  if(!Number.isSafeInteger(n)||n<=0||String(field_(d,'editionId'))!==String(n)) throw Error('Set the current edition number in the new admin panel first.');
  return {number:n,id:String(n),status:String(field_(d,'registrationStatus')),date:String(field_(d,'date')),time:String(field_(d,'time')),venue:String(field_(d,'venue')),updateTime:d.updateTime};
}
function strings_(d){const fields={};Object.keys(d).forEach(k=>fields[k]={stringValue:String(d[k]??'')});return fields;}
function statusColumn_(sheet,label){
  const last=sheet.getLastColumn(), h=sheet.getRange(1,1,1,last).getDisplayValues()[0];
  const found=h.indexOf(label);
  if(found!==-1)return found+1;
  const next=Math.max(last,COL.attendance)+1;
  if(next>sheet.getMaxColumns())sheet.insertColumnsAfter(sheet.getMaxColumns(),next-sheet.getMaxColumns());
  sheet.getRange(1,next).setValue(label);
  return next;
}
function onFormSubmit(e){
  if(!e||!e.range)throw Error('Run via an installable spreadsheet form-submit trigger.');
  const cfg=settings_(),sheet=e.range.getSheet();
  if(sheet.getParent().getId()!==cfg.sheetId||sheet.getName()!==cfg.sheetName||e.range.getRow()<=1)return;
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try{processRow_(cfg,sheet,e.range.getRow());}finally{lock.releaseLock();}
}
function processRow_(cfg,sheet,row){
  const event=event_(cfg), data=sheet.getRange(row,1,1,COL.attendance).getDisplayValues()[0];
  const v=k=>String(data[COL[k]-1]||'').trim();
  const email=v('email'),name=v('name');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!name)throw Error('Registration row has invalid name or email.');
  const sync=sheet.getRange(row,statusColumn_(sheet,'GB Firebase Sync'));
  const mail=sheet.getRange(row,statusColumn_(sheet,'GB Email Status'));
  let id=v('regId');
  if(!id){
    if(event.status!=='open')throw Error('Registration is closed or on waitlist.');
    id='GB'+event.id+'-'+Utilities.getUuid().replace(/-/g,'');
    sheet.getRange(row,COL.regId).setValue(id);
    sheet.getRange(row,COL.attendance).setValue('Not Checked In');
    SpreadsheetApp.flush();
  }
  if(!/^GB[0-9]+-[A-Za-z0-9_-]+$/.test(id)||!id.startsWith('GB'+event.id+'-'))throw Error('Row belongs to another edition or needs manual migration.');
  const fields=strings_({name,email,whatsapp:v('whatsapp'),age:v('age'),gender:v('gender'),favSong:v('favSong'),profession:v('profession'),paymentMethod:v('paymentMethod'),utr:v('utr'),transactionPhoto:v('transactionPhoto'),regId:id,paymentStatus:'Pending'});
  fields.editionNumber={integerValue:String(event.number)};
  fields.edition={integerValue:String(event.number)};
  fields.attended={booleanValue:false};
  try{
    const result=db_(cfg,'registrations?documentId='+encodeURIComponent(id),'post',{fields},[200,409]);
    if(result.status===409){
      const existing=db_(cfg,'registrations/'+encodeURIComponent(id)).data;
      if(String(field_(existing,'email')).toLowerCase()!==email.toLowerCase()||Number(field_(existing,'editionNumber')||field_(existing,'edition'))!==event.number)throw Error('Registration ID conflict; contact an administrator.');
    }
    sync.setValue('Synced');
    syncCounter_(cfg,sheet,event);
  }catch(err){sync.setValue('Review required');throw err;}
  if(String(mail.getValue())==='Sent')return;
  if(String(mail.getValue())==='Sending — review')throw Error('Email delivery uncertain; review mail history before retry.');
  if(MailApp.getRemainingDailyQuota()<1)throw Error('Daily email quota reached.');
  // Mark before dispatch so uncertain delivery is never automatically duplicated.
  mail.setValue('Sending — review');SpreadsheetApp.flush();
  sendReceipt_(name,email,id,event);
  mail.setValue('Sent');
}
function syncCounter_(cfg,sheet,event){
  const result=db_(cfg,':runAggregationQuery','post',{structuredAggregationQuery:{
    structuredQuery:{from:[{collectionId:'registrations'}],where:{fieldFilter:{field:{fieldPath:'edition'},op:'EQUAL',value:{integerValue:String(event.number)}}}},
    aggregations:[{alias:'total',count:{}}]
  }}).data;
  const count=Number(result.find(x=>x.result)?.result?.aggregateFields?.total?.integerValue);
  if(!Number.isSafeInteger(count)||count<0)throw Error('Unable to calculate registration count.');
  const current=event_(cfg);
  if(current.id!==event.id)throw Error('Edition changed during registration; review counter.');
  const path='config/event?updateMask.fieldPaths=registeredCount&currentDocument.updateTime='+encodeURIComponent(current.updateTime);
  db_(cfg,path,'patch',{fields:{registeredCount:{integerValue:String(count)}}});
}
function escape_(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function sendReceipt_(name,email,id,event){
  // QR data contains only the opaque registration ID, never personal or payment data.
  // A third-party QR generator is used; disclosure/availability must be approved before launch.
  const qr='https://api.qrserver.com/v1/create-qr-code/?size=300x300&data='+encodeURIComponent(id);
  const image=UrlFetchApp.fetch(qr,{muteHttpExceptions:true});
  if(image.getResponseCode()!==200)throw Error('QR generator unavailable.');
  const subject='Gaana Bajaana — registration received';
  const body='Hi '+name+', your registration ID is '+id+'. Payment verification is pending. Show your QR to staff at entry; a QR alone does not confirm payment.';
  const html='<div style="font-family:Arial;max-width:560px;margin:auto;background:#101016;color:#fff;padding:24px;border-radius:16px"><h1 style="color:#F5C842">GAANA BAJAANA</h1><p>Hi '+escape_(name)+',</p><p>Your registration has been received. Payment verification is pending.</p><p>'+escape_(event.date)+' • '+escape_(event.time)+' • '+escape_(event.venue)+'</p><p style="color:#F5C842;font-size:20px">'+escape_(id)+'</p><img src="cid:ticket" alt="Entry QR" width="240" height="240"><p>Show this QR to authorized staff at the entrance.</p></div>';
  MailApp.sendEmail({to:email,subject,body,htmlBody:html,inlineImages:{ticket:image.getBlob().setName('entry-qr.png')},name:'Gaana Bajaana'});
}
function setupTrigger(){
  const cfg=settings_(), sheet=SpreadsheetApp.openById(cfg.sheetId).getSheetByName(cfg.sheetName);
  if(!sheet)throw Error('Configured response sheet does not exist.');
  event_(cfg); // Verify Firebase connectivity before installing triggers.
  ScriptApp.getProjectTriggers().forEach(t=>{if(['onFormSubmit','onSheetChange'].includes(t.getHandlerFunction()))ScriptApp.deleteTrigger(t);});
  ScriptApp.newTrigger('onFormSubmit').forSpreadsheet(cfg.sheetId).onFormSubmit().create();
}
// No automatic document deletion on sheet edits; use a reviewed administrative workflow.
function onSheetChange(){}
// Old QR links and anonymous API callers receive no private information or write access.
function doGet(){return HtmlService.createHtmlOutput('<h2>Gaana Bajaana</h2><p>Please show the QR from your confirmation email to authorized event staff.</p>');}
function doPost(){return ContentService.createTextOutput(JSON.stringify({status:'disabled'})).setMimeType(ContentService.MimeType.JSON);}

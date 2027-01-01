'use strict';
function escapeHTML(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }
function safeURL(value, {relative=false, hosts=null}={}) {
  if (!value) return '';
  try {
    const raw=String(value).trim().replace(/^["']+|["']+$/g,'');
    if (!relative && !/^https:\/\//i.test(raw)) return '';
    const url=new URL(raw,location.href);
    if (url.protocol!=='https:' && !(relative && url.origin===location.origin && location.protocol==='http:')) return '';
    if (url.username || url.password || (hosts && !hosts.includes(url.hostname))) return '';
    return url.href;
  } catch { return ''; }
}
function urlAttr(value, opts={}) {return escapeHTML(safeURL(value,opts));}
function jsArg(value) { return escapeHTML(JSON.stringify(String(value ?? ''))); }
function assetURL(value) { return safeURL(value,{relative:true}); }
function csvCell(value) {let text=String(value??'');if (/^[\s]*[=+\-@\t\r]/.test(text)) text="'"+text;return '"'+text.replace(/"/g,'""')+'"';}
async function getRole(user,db) {
  if (!user || !user.emailVerified) return null;
  const snapshot=await db.collection('staffRoles').doc(user.uid).get();
  return snapshot.exists && ['admin','checkin'].includes(snapshot.data().role) ? snapshot.data().role : null;
}

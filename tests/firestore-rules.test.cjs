const {test}=require('node:test');
const fs=require('node:fs');
const {initializeTestEnvironment,assertSucceeds,assertFails}=require('@firebase/rules-unit-testing');
const {doc,collection,getDoc,getDocs,setDoc,updateDoc,writeBatch,serverTimestamp}=require('firebase/firestore');

test('Firestore access control and atomic check-in', {timeout:90000}, async()=>{
 const env=await initializeTestEnvironment({projectId:'demo-gaana-bajaana',firestore:{rules:fs.readFileSync('firestore.rules','utf8')}});
 try{
  await env.withSecurityRulesDisabled(async ctx=>{
   const db=ctx.firestore();
   for(const [path,data] of Object.entries({
    'staffRoles/admin':{role:'admin'},'staffRoles/scanner':{role:'checkin'},
    'config/event':{editionNumber:8,editionId:'8',checkInEnabled:true},
    'registrations/GB8-valid':{editionNumber:8,paymentStatus:'Verified',attended:false},
    'registrations/GB8-unpaid':{editionNumber:8,paymentStatus:'Pending',attended:false},
    'registrations/GB7-old':{editionNumber:7,paymentStatus:'Verified',attended:false},
    'messages/m1':{name:'Synthetic',message:'Synthetic'},
    'testimonials/approved':{approved:true},'testimonials/pending':{approved:false},
    'eventAttendance/8':{count:0}
   })) await setDoc(doc(db,path),data);
  });
  const anon=env.unauthenticatedContext().firestore();
  const visitor=env.authenticatedContext('visitor',{email_verified:true}).firestore();
  const admin=env.authenticatedContext('admin',{email_verified:true}).firestore();
  const scanner=env.authenticatedContext('scanner',{email_verified:true}).firestore();
  const unverified=env.authenticatedContext('admin',{email_verified:false}).firestore();
  await assertSucceeds(getDoc(doc(anon,'config/event')));
  await assertSucceeds(getDoc(doc(anon,'testimonials/approved')));
  await assertFails(getDoc(doc(anon,'testimonials/pending')));
  await assertFails(getDoc(doc(anon,'registrations/GB8-valid')));
  await assertFails(getDocs(collection(visitor,'registrations')));
  await assertFails(getDoc(doc(anon,'messages/m1')));
  await assertFails(setDoc(doc(visitor,'staffRoles/visitor'),{role:'admin'}));
  await assertFails(updateDoc(doc(admin,'staffRoles/scanner'),{role:'admin'}));
  await assertFails(getDoc(doc(unverified,'registrations/GB8-valid')));
  await assertSucceeds(getDoc(doc(admin,'staffRoles/admin')));
  await assertSucceeds(getDocs(collection(admin,'registrations')));
  await assertSucceeds(getDoc(doc(scanner,'registrations/GB8-valid')));
  await assertFails(getDocs(collection(scanner,'registrations')));
  await assertFails(updateDoc(doc(scanner,'registrations/GB8-unpaid'),{paymentStatus:'Verified'}));
  await assertFails(updateDoc(doc(visitor,'config/event'),{checkInEnabled:false}));
  await assertFails(updateDoc(doc(scanner,'eventAttendance/8'),{count:500}));
  const scan=(id,count)=>{
   const batch=writeBatch(scanner);
   batch.update(doc(scanner,'registrations',id),{attended:true,checkedInAt:serverTimestamp(),checkedInBy:'scanner',checkedInEdition:'8'});
   batch.set(doc(scanner,'eventAttendance/8'),{count,lastCheckInId:id,updatedAt:serverTimestamp()});
   return batch.commit();
  };
  await assertFails(scan('GB7-old',1));
  await assertFails(scan('GB8-unpaid',1));
  await assertSucceeds(scan('GB8-valid',1));
  await assertFails(scan('GB8-valid',2));
 }finally{await env.cleanup();}
});

import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
function element() {return {textContent:'',innerText:'',innerHTML:'',children:[],classList:{add(){}},append(...x){this.children.push(...x);},addEventListener(type,fn){this[type]=fn;}};}
let antal=0;
async function koer(side,svar,patient='1') {
 const el={};const calls=[];const redirects=[];
 const context={document:{getElementById(id){return el[id]??=element();},createElement:element},window:{location:{replace(x){redirects.push(x);}}},sessionStorage:{getItem(){return patient;},removeItem(){}},fetch:async(path)=>{calls.push(path);const r=svar(path,calls.length);return {status:r.status,ok:r.status>=200&&r.status<300,json:async()=>r.data};},Date,Number,Error};
 vm.runInNewContext(await readFile('public/'+side+'.js','utf8'),context);
 await new Promise(resolve=>setTimeout(resolve,20));
 return {el,calls,redirects};
}
for(const side of ['patientliste','patientdetalje']) {
 let r=await koer(side,()=>({status:401}));assert.deepEqual(r.calls,['/api/me']);assert.equal(r.redirects[0],'login.html');antal++;
 r=await koer(side,(p,n)=>n===1?{status:200,data:{brugernavn:'test'}}:{status:401});assert.equal(r.redirects[0],'login.html');antal++;
 r=await koer(side,()=>({status:500}));assert.equal(r.redirects.length,0);assert.equal(r.calls.length,1);antal++;
}
const fixture=p=>({status:200,data:p==='/api/me'?{brugernavn:'test'}:p==='/api/patients'?[{id:1,navn:'Mette'},{id:2,navn:'Kasper'}]:p.endsWith('/maaleplaner')?[{maaleplan_id:1,planlagt_tid:'2020-01-01 09:00:00'},{maaleplan_id:2,planlagt_tid:'2020-01-02 09:00:00'},{maaleplan_id:3,planlagt_tid:'2099-01-01 09:00:00'}]:p==='/api/maalinger'?[{maaleplan_id:1,blodsukker:'6.7',maalt_tid:'2020-01-01 09:05:00'}]:{id:2,navn:'Kasper'}});
let r=await koer('patientliste',fixture);assert.equal(r.el.patienter.children.length,2);antal++;
r=await koer('patientdetalje',fixture,'2');assert.equal(r.el['patient-navn'].textContent,'Kasper');assert.equal(r.el.maaleplan.children.length,3);const states=r.el.maaleplan.children.map(row=>row.children[3].children[0].textContent);assert.deepEqual(states,['Registreret','Mangler registrering','Planlagt']);antal++;
r=await koer('patientdetalje',fixture,null);assert.deepEqual(r.calls,['/api/me']);assert.match(r.el['detalje-besked'].innerText,/mangler/);antal++;
console.log(antal+' tests af patientsider bestået: login, udløb, serverfejl, patientskift, status og manglende valg.');

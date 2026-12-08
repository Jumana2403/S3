import { spawn } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
process.loadEnvFile(process.argv[2] || '.env');
const konto = JSON.parse(await readFile(process.argv[3], 'utf8'))[3];
const env = { ...process.env, PORT: '3147', SESSION_SECRET: randomBytes(32).toString('hex') };
delete env.VERCEL;
let server;
const resultater = [];
async function start() {
 server = spawn(process.execPath, ['server.js'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
 for (let i=0;i<80;i++) {
  try { const r=await fetch('http://127.0.0.1:3147/login.html'); if(r.ok)return; } catch {}
  await new Promise(resolve=>setTimeout(resolve,100));
 }
 throw new Error('Serveren startede ikke.');
}
async function stop() {
 if(!server || server.exitCode!==null)return;
 await new Promise(resolve=>{server.once('exit',resolve);server.kill();});
}
async function kald(path, method='GET', body, cookie) {
 const headers={};if(body)headers['Content-Type']='application/json';if(cookie)headers.Cookie=cookie;
 return fetch('http://127.0.0.1:3147'+path,{method,headers,body:body?JSON.stringify(body):undefined});
}
async function tjek(navn,path,method,body,cookie,status) {
 const r=await kald(path,method,body,cookie);assert.equal(r.status,status,navn);
 resultater.push({test:navn,status:r.status});return r;
}
try {
 await start();
 const routes=[['GET','/api/me'],['POST','/api/logout'],['GET','/api/min-maaleplan'],['GET','/api/patients'],['GET','/api/patients/1'],['GET','/api/patients/1/maaleplaner'],['POST','/api/patients'],['GET','/api/maalinger'],['POST','/api/maalinger']];
 for(const [method,path]of routes)await tjek('Uden login '+method+' '+path,path,method,method==='POST'?{}:undefined,undefined,401);
 await tjek('Manglende loginfelter','/api/login','POST',{},undefined,400);
 await tjek('Forkert password','/api/login','POST',{brugernavn:konto.brugernavn,password:'forkert'},undefined,401);
 const login=await tjek('Korrekt login','/api/login','POST',konto,undefined,200);
 const cookie=login.headers.get('set-cookie').split(';')[0];
 const bruger=await login.json();assert.equal(bruger.brugernavn,konto.brugernavn);assert.equal(bruger.password_hash,undefined);
 for(const path of ['/api/me','/api/min-maaleplan','/api/patients','/api/patients/1','/api/patients/2','/api/patients/1/maaleplaner','/api/maalinger'])await tjek('Med login '+path,path,'GET',undefined,cookie,200);
 await tjek('Beskyttet POST valideres efter login','/api/maalinger','POST',{},cookie,400);
 await stop();await start();
 const me=await tjek('Session bevaret efter servergenstart','/api/me','GET',undefined,cookie,200);assert.equal((await me.json()).id,bruger.id);
 await tjek('Logout','/api/logout','POST',undefined,cookie,204);
 await tjek('Gammel cookie afvises efter logout','/api/me','GET',undefined,cookie,401);
 await tjek('Patientdata afvises efter logout','/api/patients','GET',undefined,cookie,401);
 await writeFile('tests/login-resultater.json',JSON.stringify({dato:new Date().toISOString(),base:'1ea51a5',resultater},null,2));
 console.log(resultater.length+' integrationstests bestået. Ingen målinger eller patienter oprettet.');
} finally { await stop(); }

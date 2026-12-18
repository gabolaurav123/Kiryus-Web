// Integration test against a disposable local PostgreSQL database and the production build.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";

const database = new URL(process.env.KIRYUS_TEST_POSTGRES);
assert.ok(["localhost","127.0.0.1"].includes(database.hostname) && database.protocol.startsWith("postgres") && !database.search);
const port = "3182", origin = "https://www.comunidadkiryus.org", url = "http://127.0.0.1:" + port;
const email = "qa@example.com", password = randomUUID();
const server = spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port",port],{
  stdio:"inherit",env:{...process.env,DATABASE_URL:database.href,CRM_ADMIN_EMAIL:email,CRM_ADMIN_PASSWORD:password,CRM_LEADS_ENABLED:"true",NEXT_PUBLIC_SITE_URL:origin}
});
async function api(path, cookie, data, code=200) {
  const res=await fetch(url+"/api/admin/"+path,{method:data?"POST":"GET",headers:{origin,cookie,"content-type":"application/json"},body:data?JSON.stringify(data):undefined});
  const body=await res.json();
  assert.equal(res.status,code,path+" "+res.status+" "+(body.error??""));
  return path==="login" ? res.headers.get("set-cookie").split(";")[0] : body;
}
const view = async (path,cookie="",status=200)=>{
  const response=await fetch(url+path,{redirect:"manual",headers:{cookie}});
  assert.equal(response.status,status,path+" response "+response.status);
  return response.text();
};
try {
  for(let i=0;i<50;i++) {
    if(await fetch(url+"/admin/login").then(res=>res.ok).catch(()=>false)) break;
    await wait(250);
  }
  await api("catalog","",null,401);
  const admin=await api("login","",{email,password});
  const team={};
  for(const role of ["editor","sales"]) {
    const email=role+"-"+randomUUID()+"@example.com";
    await api("users",admin,{email,role,password,name:"Equipo de pruebas"},201);
    team[role]=await api("login","",{email,password});
  }
  for(const path of ["","/usuarios","/contenido","/eventos","/publicaciones","/inventario","/ventas","/compradores","/consultas","/visitantes","/whatsapp","/meta","/crm"]) await view("/admin"+path,admin);
  await api("directory",team.editor,null,403);
  await api("meta",team.editor,null,403);
  await api("meta",team.sales,null,403);
  const contact = await api("directory",team.sales,{name:"Persona de prueba",email:randomUUID()+"@example.org"},201);
  assert((await api("directory",admin)).rows.some(row=>row.id===contact.id));
  await api("sales",team.editor,null,403);
  await api("catalog",team.sales,{},403);
  await api("users",team.sales,null,403);
  await api("visitantes?resumen=1",team.sales,null,403);
  const stats = await api("visitantes?resumen=1",admin);
  assert.equal(typeof stats.visitors,"number");
  assert.ok(!("directory" in stats));
  const save=async data=>(await api("catalog",team.editor,data)).item;
  const draft=await save({kind:"curso",id:"",status:"draft",title:randomUUID(),summary:"Curso comunitario",body:"Contenido",currency:"ARS",price:120,stock:2,link:"",date:"",location:""});
  const path="/recursos/"+draft.id;
  await view(path,"",404);
  const published=await save({...draft,status:"published"});
  await api("catalog",admin,draft,409);
  for (const page of ["/","/blog",path]) {
    const html=await view(page);
    assert.ok(html.includes(draft.title),page+" missing publication");
    assert.ok(!html.includes(team.editor)&&!html.includes(published.author),"private credentials");
  }
  const order={id:randomUUID(),item:draft.id,version:published.version,units:2,buyer:"Persona de prueba",email:"test@example.com",phone:"",notes:""};
  const seller=team.sales;
  const sales=await Promise.all([api("sales",seller,order),api("sales",seller,order)]);
  assert.equal(sales[0].sale.total,240);
  assert.equal(sales[1].sale.id,order.id);
  await api("sales",seller,{...order,id:randomUUID()},409);
  const current=async()=>(await api("catalog",admin)).items.find(row=>row.id===draft.id);
  assert.equal((await current()).stock,0);
  assert.ok((await view(path)).includes("Agotado"));
  const cancel={action:"cancel",id:order.id};
  await api("sales",seller,cancel,403);
  await api("sales",admin,cancel);
  await api("sales",admin,cancel);
  assert.equal((await current()).stock,2);
  for (const status of ["hidden","deleted","draft","deleted"]) {
    const item=await save({...await current(),status});
    assert.equal(item.status,status);
    await view(path,"",404);
  }
  console.log("PostgreSQL · paneles, permisos, publicación, compra, anulación e inventario OK");
} finally {server.kill();}

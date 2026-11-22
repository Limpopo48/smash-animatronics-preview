/* Assemble the original runtime in its exact module order (no minification or rewriting). */
const fs=require('node:fs');
const path=require('node:path');
const cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
const dir=path.join(root,'src','runtime_parts');
const files=fs.readdirSync(dir).filter(name=>/^\d{3}_[^/]+\.js$/.test(name)).sort();
if(files.length<75)throw new Error('Missing runtime modules: '+files.length);
let out='';
for(const filename of files)out+=fs.readFileSync(path.join(dir,filename),'utf8');
const target=path.join(root,'public','runtime.js');
fs.writeFileSync(target,out,'utf8');
cp.execFileSync(process.execPath,['--check',target],{stdio:'inherit'});
for(const file of ['index.html','crazygames.js','meta_ui_v137.css','release-config.js','assets/freddy/start.bin','assets/environment/v195/office_v199.webp']){
  if(!fs.existsSync(path.join(root,'public',file)))throw new Error('Missing game asset: '+file);
}
console.log(`Build OK: ${files.length} modules, ${(Buffer.byteLength(out)/1048576).toFixed(2)} MiB JavaScript`);

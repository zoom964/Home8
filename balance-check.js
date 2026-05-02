const fs = require('fs');
const html = fs.readFileSync('public/index.html', 'utf8');
const match = html.match(/<script type="text\/babel"[^>]*>([\s\S]*?)<\/script>/);
const script = match[1];

let braces=0, brackets=0, parens=0;
let inStr=false, strChar='';
let line=1;
for(let i=0;i<script.length;i++){
  const c=script[i];
  if(c==='\n') line++;
  if(inStr){
    if(c===strChar && script[i-1]!=='\\') inStr=false;
    continue;
  }
  if(c==='"'||c==="'"||c==='`'){inStr=true;strChar=c;continue;}
  if(c==='{') braces++;
  if(c==='}') { braces--; if(braces<-5){ console.log('Extra } near line',line); process.exit(1); } }
  if(c==='[') brackets++;
  if(c===']') brackets--;
  if(c==='(') parens++;
  if(c===')') parens--;
}
console.log('Final - braces:',braces,'brackets:',brackets,'parens:',parens);
console.log(braces===0&&brackets===0&&parens===0 ? 'BALANCED OK' : 'IMBALANCE DETECTED');

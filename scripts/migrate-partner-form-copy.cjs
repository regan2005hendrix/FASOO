const ts=require('typescript');
const fs=require('fs');
const {execFileSync}=require('child_process');
const source=execFileSync('git',['show','ad2bcf8:src/components/partner/PartnerApplicationClient.tsx'],{encoding:'utf8'});
const sf=ts.createSourceFile('PartnerApplicationClient.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const copy=[];
const decode=s=>s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&gt;/g,'>').replace(/&lt;/g,'<');
const jsxText=s=>{
 const lines=decode(s).split(/\r\n|\n|\r/);let last=0;lines.forEach((line,i)=>{if(/[^ \t]/.test(line))last=i;});
 return lines.map((line,i)=>{let value=line.replace(/\t/g,' ');if(i!==0)value=value.replace(/^ +/,'');if(i!==lines.length-1)value=value.replace(/ +$/,'');return value+(value&&i!==last?' ':'');}).join('');
};
const makeText=(value,location='Text')=>{
 const key=`formText_${copy.length+1}`;
 copy.push({_type:'formCopy',_key:key,key,label:`${location}: ${value.slice(0,75)}`,value});
 return ts.factory.createCallExpression(ts.factory.createIdentifier('text'),undefined,[ts.factory.createStringLiteral(key),ts.factory.createStringLiteral(value)]);
};
const result=ts.transform(sf,[context=>root=>{
 function visitExpression(n){
  if(ts.isJsxElement(n)||ts.isJsxFragment(n)||ts.isJsxSelfClosingElement(n))return visit(n);
  if(ts.isConditionalExpression(n)){
   const branch=b=>ts.isStringLiteral(b)?makeText(b.text,'Button / form state'):ts.visitNode(b,visitExpression);
   return ts.factory.updateConditionalExpression(n,n.condition,n.questionToken,branch(n.whenTrue),n.colonToken,branch(n.whenFalse));
  }
  return ts.visitEachChild(n,visitExpression,context);
 }
 function visit(n){
  if(ts.isJsxText(n)){
   const value=jsxText(n.text);
   return value.trim()?ts.factory.createJsxExpression(undefined,makeText(value)):n;
  }
  if(ts.isJsxAttribute(n)&&n.name.getText()==='placeholder'&&n.initializer&&ts.isStringLiteral(n.initializer))return ts.factory.updateJsxAttribute(n,n.name,ts.factory.createJsxExpression(undefined,makeText(n.initializer.text,'Input placeholder')));
  if(ts.isJsxAttribute(n))return n;
  if(ts.isJsxExpression(n)&&n.expression)return ts.factory.updateJsxExpression(n,ts.visitNode(n.expression,visitExpression));
  return ts.visitEachChild(n,visit,context);
 }
 return ts.visitNode(root,visit);
}]);
let output=ts.createPrinter({newLine:ts.NewLineKind.LineFeed}).printFile(result.transformed[0]);
output=output.replace('export function PartnerApplicationClient() {','export function PartnerApplicationClient({ copy = {} }: { copy?: Record<string, string> }) {\n    const text = (key: string, fallback: string) => copy[key] ?? fallback;');
output=output.replace('{veh.label}', '{text(`vehicle_${veh.value}`, veh.label)}');
const vehicles=[];
function findVehicles(n){if(ts.isVariableDeclaration(n)&&n.name.getText()==='TWO_WHEELER_VEHICLES'){
 for(const item of n.initializer.elements){const values=Object.fromEntries(item.properties.filter(p=>p.initializer&&ts.isStringLiteral(p.initializer)).map(p=>[p.name.getText(),p.initializer.text]));vehicles.push(values);}
}ts.forEachChild(n,findVehicles);}findVehicles(sf);
for(const vehicle of vehicles){const key=`vehicle_${vehicle.value}`;copy.push({_type:'formCopy',_key:`vehicle_${copy.length+1}`,key,label:`Vehicle option: ${vehicle.value}`,value:vehicle.label});}
fs.writeFileSync('src/components/partner/PartnerApplicationClient.tsx',output);
const pages=JSON.parse(fs.readFileSync('src/content/information-pages.json','utf8'));
pages.partner.components.find(c=>c._type==='partnerApplication').copy=copy;
fs.writeFileSync('src/content/information-pages.json',JSON.stringify(pages,null,2)+'\n');
console.log('Migrated',copy.length,'editable partner form labels and text entries.');

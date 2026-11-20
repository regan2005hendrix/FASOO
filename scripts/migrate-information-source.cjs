// Capture the existing informational page copy as structured CMS data.
// This source revision is intentionally fixed so rerunning cannot read the new renderer.
const ts = require('typescript');
const fs = require('fs');
const {execFileSync} = require('child_process');
const routes = ['privacy','terms','refunds','hygiene','security','support','partner'];
let serial = 0;
const key = () => `content_${++serial}`;
const decode = text => text.replace(/&(?:amp|quot|apos|lt|gt|nbsp|#39|#\d+);/g, entity => ({'&amp;':'&','&quot;':'"','&apos;':"'",'&#39;':"'",'&lt;':'<','&gt;':'>','&nbsp;':' '}[entity] || String.fromCharCode(Number(entity.slice(2,-1)))));
const tag = node => ts.isJsxElement(node) ? node.openingElement.tagName.getText() : ts.isJsxSelfClosingElement(node) ? node.tagName.getText() : '';
const attr = (node,name) => {
  const attributes = ts.isJsxElement(node) ? node.openingElement.attributes : node.attributes;
  const item = attributes?.properties.find(p=>p.name?.getText()===name);
  return item?.initializer && ts.isStringLiteral(item.initializer) ? decode(item.initializer.text) : '';
};
const descendants = (node,predicate) => {const found=[];function visit(n){if(predicate(n))found.push(n);ts.forEachChild(n,visit);}visit(node);return found;};
function plain(node){
 if(ts.isJsxText(node))return decode(node.text.replace(/\s+/g,' '));
 if(ts.isJsxExpression(node))return node.expression && ts.isStringLiteral(node.expression) ? node.expression.text : '';
 return Array.from(node.children||[]).map(plain).join('');
}
function paragraph(node,style='normal',listItem){
 const markDefs=[];const children=[];
 function walk(n,marks=[]){
  if(ts.isJsxText(n)){const text=plain(n);if(text)children.push({_type:'span',_key:key(),text,marks});return;}
  if(ts.isJsxExpression(n)){const text=plain(n);if(text)children.push({_type:'span',_key:key(),text,marks});return;}
  const name=tag(n);let next=marks;
  if(['strong','b','em','i','u'].includes(name))next=[...marks,({b:'strong',i:'em',u:'underline'})[name]||name];
  if(['a','Link'].includes(name)){const id=key();markDefs.push({_type:'link',_key:id,href:attr(n,'href')});next=[...marks,id];}
  for(const child of n.children||[])walk(child,next);
 }
 walk(node);if(children.length){children[0].text=children[0].text.trimStart();children[children.length-1].text=children[children.length-1].text.trimEnd();}
 return {_type:'block',_key:key(),style,markDefs,children,...(listItem?{listItem,level:1}:{})};
}
function blocks(nodes){
 const result=[];
 for(const node of nodes){const name=tag(node);
  if(['p','h2','h3','h4','Link','a'].includes(name))result.push(paragraph(node,name.startsWith('h')?'h3':'normal'));
  else if(['ul','ol'].includes(name))for(const li of node.children.filter(n=>tag(n)==='li'))result.push(paragraph(li,'normal',name==='ol'?'number':'bullet'));
  else if(name)result.push(...blocks(node.children||[]));
 }
 return result.filter(block=>block.children.some(span=>span.text.trim()));
}
const pages={};
for(const route of routes){
 const source=execFileSync('git',['show',`ad2bcf8:src/app/${route}/page.tsx`],{encoding:'utf8'});
 const sf=ts.createSourceFile(route+'.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 const main=descendants(sf,n=>tag(n)==='main')[0];
 const card=main.children.find(n=>tag(n)==='div');
 const badge=card.children.find(n=>tag(n)==='div');
 const title=card.children.find(n=>tag(n)==='h1');
 const subtitle=card.children.find(n=>tag(n)==='p');
 const components=[];
 for(const node of card.children){if(!tag(node)||[badge,title,subtitle].includes(node))continue;
  if(descendants(node,n=>tag(n)==='PartnerApplicationClient').length){components.push({_type:'partnerApplication',_key:key(),enabled:true,title:'Partner Application Form',copy:[]});continue;}
  if(attr(node,'className').includes('grid-cols')){
   components.push({_type:'featureGrid',_key:key(),enabled:true,title:'Highlights',cards:node.children.filter(n=>tag(n)==='div').map((n,index)=>({ _type:'pageFeatureCard',_key:key(),title:plain(descendants(n,x=>tag(x)==='h3')[0]).trim(),description:plain(descendants(n,x=>tag(x)==='p')[0]).trim(),tone:['green','indigo','purple'][index]||'indigo',icon:['check','shield','clock'][index]||'check'}))});continue;
  }
  for(const section of node.children||[]){if(!tag(section))continue;
   if(tag(section)==='section'){
    const heading=section.children.find(n=>tag(n)==='h2');
    const body=section.children.filter(n=>n!==heading);
    const faqs=descendants(section,n=>tag(n)==='h4');
    if(faqs.length){components.push({_type:'faqSection',_key:key(),enabled:true,title:plain(heading).trim(),items:faqs.map(n=>{const parent=n.parent;return {_type:'pageQuestion',_key:key(),question:plain(n).trim(),answer:blocks(parent.children.filter(c=>c!==n))};})});}
    else components.push({_type:'textSection',_key:key(),enabled:true,title:plain(heading).trim(),body:blocks(body)});
   }else{
    const cta=section.children.find(n=>tag(n)==='Link');
    components.push({_type:'contactSection',_key:key(),enabled:true,title:'Contact & Next Steps',body:blocks(section.children.filter(n=>n!==cta)),...(cta?{buttonLabel:plain(cta).trim(),buttonLink:attr(cta,'href')}:{})});
   }
  }
 }
 const metadata=descendants(sf,n=>ts.isVariableDeclaration(n)&&n.name.getText()==='metadata')[0].initializer;
 const metaString=name=>metadata.properties.find(p=>p.name?.getText()===name)?.initializer?.text||'';
 pages[route]={_id:`site-page-${route}`,_type:'informationPage',pageKey:route,title:plain(title).trim(),badge:plain(badge).trim(),subtitle:plain(subtitle).trim(),seoTitle:metaString('title'),seoDescription:metaString('description'),showFooterLinks:['privacy','terms','security'].includes(route),components};
 console.log(route,pages[route].title,components.map(c=>c._type).join(','));
}
fs.mkdirSync('src/content',{recursive:true});
fs.writeFileSync('src/content/information-pages.json',JSON.stringify(pages,null,2)+'\n');

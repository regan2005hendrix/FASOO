import { BrandLogo } from "@/components/BrandLogo";
import type { ReactNode } from 'react';
import Link from 'next/link';
import { PartnerApplicationClient } from '@/components/partner/PartnerApplicationClient';
import { getBreadcrumbSchema } from '@/lib/schema';
import { getInformationPage, getInformationChrome, safePageHref, type InformationPageKey, type PageTextBlock, type PageComponent } from '@/lib/informationPages';

function RichParagraph({block}:{block:PageTextBlock}) {
  return <>{(block.children||[]).map(span=>{
    let child:ReactNode = span.text;
    for(const mark of span.marks||[]) {
      if(mark==='strong')child=<strong>{child}</strong>;
      else if(mark==='em')child=<em>{child}</em>;
      else if(mark==='underline')child=<u>{child}</u>;
      else {
        const link=block.markDefs?.find(item=>item._key===mark&&item._type==='link');
        if(link)child=<Link href={safePageHref(link.href)} className="font-bold text-indigo-600 underline underline-offset-2">{child}</Link>;
      }
    }
    return <span key={span._key}>{child}</span>;
  })}</>;
}

function RichText({value=[]}:{value?:PageTextBlock[]}) {
  const nodes:ReactNode[]=[];
  for(let index=0;index<value.length;index++) {
    const block=value[index];
    if(block._type!=='block')continue;
    if(block.listItem) {
      const items=[block];
      while(value[index+1]?.listItem===block.listItem)items.push(value[++index]);
      const Tag=block.listItem==='number'?'ol':'ul';
      nodes.push(<Tag key={block._key} className={`${block.listItem==='number'?'list-decimal':'list-disc'} space-y-1.5 pl-5 text-slate-600`}>{items.map(item=><li key={item._key}><RichParagraph block={item}/></li>)}</Tag>);
    } else if(block.style==='h3')nodes.push(<h3 key={block._key} className="pt-2 font-black text-[#0A1068]"><RichParagraph block={block}/></h3>);
    else nodes.push(<p key={block._key}><RichParagraph block={block}/></p>);
  }
  return <div className="space-y-3 break-words">{nodes}</div>;
}

function CardIcon({name}:{name?:string}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-4 w-4">
    {name==='shield'?<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>:
     name==='clock'?<><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></>:
     name==='mail'?<><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 6 10 7L22 6"/></>:
     name==='pin'?<><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2"/></>:
     <path d="m4 12 5 5L20 6"/>}
  </svg>;
}

function Component({component}:{component:PageComponent}) {
  switch(component._type) {
    case 'textSection':return <section>{component.title&&<h2 className="mb-2 text-lg font-black text-[#0A1068]">{component.title}</h2>}<RichText value={component.body}/></section>;
    case 'featureGrid':return <section aria-label={component.title||'Highlights'} className="grid grid-cols-1 gap-4 md:grid-cols-3">{component.cards?.map(card=>{
      const tone=({green:'bg-emerald-50 border-emerald-200',purple:'bg-purple-50 border-purple-200',amber:'bg-amber-50 border-amber-200',indigo:'bg-indigo-50 border-indigo-200'} as Record<string,string>)[card.tone||'indigo']||'bg-indigo-50 border-indigo-200';
      return <div key={card._key} className={`rounded-2xl border p-4 ${tone}`}><div className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl bg-[#0A1068] text-[#CCFF00]"><CardIcon name={card.icon}/></div><h3 className="text-sm font-black text-[#0A1068]">{card.title}</h3><p className="mt-1 text-xs text-slate-600">{card.description}</p></div>;
    })}</section>;
    case 'faqSection':return <section>{component.title&&<h2 className="mb-3 text-lg font-black text-[#0A1068]">{component.title}</h2>}<div className="space-y-3">{component.items?.map(item=><div key={item._key} className="rounded-xl border border-purple-100 bg-purple-50/50 p-3"><h3 className="mb-1 text-xs font-black text-[#0A1068]">{item.question}</h3><div className="text-xs text-slate-600"><RichText value={item.answer}/></div></div>)}</div></section>;
    case 'contactSection':return <section className="flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center"><div className="text-xs text-slate-600"><RichText value={component.body}/></div>{component.buttonLabel&&component.buttonLink&&<Link href={safePageHref(component.buttonLink)} className="shrink-0 rounded-xl bg-[#0A1068] px-5 py-3 text-xs font-black text-white transition-colors hover:bg-[#070CA6]">{component.buttonLabel}</Link>}</section>;
    case 'partnerApplication':return <PartnerApplicationClient copy={Object.fromEntries((component.copy||[]).map(item=>[item.key,item.value]))}/>;
    default:return null;
  }
}

export async function InformationPage({pageKey}:{pageKey:InformationPageKey}) {
  const [page,chrome]=await Promise.all([getInformationPage(pageKey),getInformationChrome()]);
  const breadcrumb=getBreadcrumbSchema([{name:'Home',url:'/'},{name:page.title,url:`/${pageKey}`}]);
  return <div className="flex min-h-screen flex-col bg-[#ECE4F9] text-[#0A1068]">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb).replace(/</g,'\\u003c')}}/>
    <header className="sticky top-0 z-40 bg-[#070CA6] text-white shadow-xl"><div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
      <Link href="/" className="flex items-center gap-2.5"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#CCFF00] text-xl font-black text-[#0A1068]"><BrandLogo markOnly decorative className="h-full w-full" /></span><span><span className="text-xl font-black tracking-tight">{chrome.brandName}</span><span className="block text-[8px] font-extrabold uppercase tracking-widest text-[#CCFF00]">{chrome.brandTagline}</span></span></Link>
      <Link href="/" className="shrink-0 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-black hover:bg-white/20">{chrome.homeLabel}</Link>
    </div></header>
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6"><div className="rounded-[32px] border border-purple-100 bg-white p-6 shadow-[0_12px_36px_rgba(10,16,104,0.06)] sm:p-10">
      {page.badge&&<div className="mb-4 inline-flex rounded-full bg-[#0A1068] px-3.5 py-1.5 text-xs font-black uppercase tracking-wider text-[#CCFF00]">{page.badge}</div>}
      <h1 className="mb-2 text-3xl font-black tracking-tight sm:text-4xl">{page.title}</h1>
      {page.subtitle&&<p className="mb-8 text-xs font-bold text-slate-400">{page.subtitle}</p>}
      <div className="space-y-8 text-sm leading-relaxed text-slate-700">{page.components?.filter(item=>item.enabled!==false).map(component=><Component key={component._key} component={component}/>)}</div>
    </div></main>
    <footer className="mt-12 border-t border-indigo-900/40 bg-[#05084D] py-6 text-xs text-indigo-200"><div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row">
      <p>{chrome.copyright.replaceAll('{year}',String(new Date().getFullYear()))}</p>
      {page.showFooterLinks&&<nav aria-label="Page footer" className="flex flex-wrap justify-center gap-6">{chrome.footerLinks?.map(link=><Link key={link._key} href={safePageHref(link.href)} aria-current={link.href===`/${pageKey}`?'page':undefined} className={link.href===`/${pageKey}`?'font-bold text-white':'hover:text-white'}>{link.label}</Link>)}</nav>}
    </div></footer>
  </div>;
}

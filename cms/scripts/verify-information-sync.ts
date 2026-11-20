import { getCliClient } from 'sanity/cli';

const client = getCliClient({apiVersion:'2026-11-01'});

async function main() {
  const id='site-page-privacy';
  const original=await client.getDocument<{_id:string;_rev:string;seoDescription?:string}>(id);
  if(!original)throw new Error('Privacy page document is missing.');
  const marker=`CMS_SYNC_${Date.now()}`;
  const changed=await client.patch(id).ifRevisionId(original._rev).set({seoDescription:`${original.seoDescription||''} ${marker}`}).commit();
  try {
    const response=await fetch('https://fasoofood.vercel.app/privacy',{headers:{'User-Agent':'Googlebot'}});
    const html=await response.text();
    if(!response.ok||!html.includes(marker))throw new Error('Published CMS change did not reach the live page.');
    console.log('Verified: a published Sanity edit is reflected by the live page without deployment.');
  } finally {
    const restore=client.patch(id).ifRevisionId(changed._rev);
    if(original.seoDescription===undefined)restore.unset(['seoDescription']);
    else restore.set({seoDescription:original.seoDescription});
    await restore.commit();
    console.log('Restored original search description.');
  }
  const restored=await fetch('https://fasoofood.vercel.app/privacy',{headers:{'User-Agent':'Googlebot'}}).then(response=>response.text());
  if(restored.includes(marker))throw new Error('Live page still contains the verification marker after restoration.');
  console.log('Verified: the live page also reflects the restored description.');
}

main().catch(error=>{console.error(error);process.exitCode=1;});

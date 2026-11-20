import { getCliClient } from 'sanity/cli';
import pages from '../../src/content/information-pages.json';
import chrome from '../../src/content/information-chrome.json';

const client = getCliClient({apiVersion:'2026-11-01'});

async function main() {
  for(const page of Object.values(pages)) {
    await client.createIfNotExists(page);
    console.log(`Ready: /${page.pageKey} — ${page.components.length} components`);
  }
  await client.createIfNotExists({_id:'information-page-chrome',_type:'informationChrome',title:'Information Page Header & Footer',...chrome});
  console.log('Shared information page header and footer are ready.');
}

main().catch(error=>{console.error(error);process.exitCode=1;});

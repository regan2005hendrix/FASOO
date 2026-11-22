const {chromium,expect}=require('@playwright/test');
const fs=require('node:fs');
const base=new URL(process.argv[2]).origin;
const output=require('node:path').join(process.cwd(),'test-results','live-location');
fs.mkdirSync(output,{recursive:true});
const result=[];
const location=()=>({success:true,area:'Sonapur',city:'Mira-Bhayandar',state:'Maharashtra',pincode:'401107',label:'Mira-Bhayandar · Sonapur',formatted:'Sonapur, Mira-Bhayandar, Maharashtra, 401107, India',latitude:19.28,longitude:72.86,requiresAddressConfirmation:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 async function setup(width=390,accuracy=35){
  const context=await browser.newContext({viewport:{width,height:844},ignoreHTTPSErrors:true,permissions:['geolocation'],geolocation:{latitude:19.28,longitude:72.86,accuracy}});
  await context.addInitScript(()=>{
   window.__gpsOptions=[];
   window.__gpsTrace=[];
   const current=navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);
   navigator.geolocation.getCurrentPosition=(success,error,options)=>{window.__gpsTrace.push({event:'current-start',options});return current(p=>{window.__gpsTrace.push({event:'current-result',accuracy:p.coords.accuracy,age:Date.now()-p.timestamp});success(p)},error,options)};
   const watch=navigator.geolocation.watchPosition.bind(navigator.geolocation);
   const clear=navigator.geolocation.clearWatch.bind(navigator.geolocation);
   navigator.geolocation.clearWatch=id=>{window.__gpsTrace.push({event:'clear',time:Date.now()});return clear(id)};
   navigator.geolocation.watchPosition=(success,error,options)=>{window.__gpsOptions.push(options);window.__gpsTrace.push({event:'watch-start',time:Date.now()});return watch(p=>{window.__gpsTrace.push({event:'watch-result',accuracy:p.coords.accuracy,age:Date.now()-p.timestamp,time:Date.now()});success(p)},e=>{window.__gpsTrace.push({event:'watch-error',code:e.code,message:e.message,time:Date.now()});error(e)},options)};
  });
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  return {context,page,errors};
 }
 async function openLocation(page,width){await page.getByTitle(width>=768?'Change Delivery Location':'Tap to change location',{exact:true}).click()}
 const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('fasoo_location')||'null'));
 try{
  for(const width of [390,1440]){
   const {context,page,errors}=await setup(width,width===390?5000:35);let requests=0;
   await page.route('**/api/geocode/reverse?**',route=>{requests++;const q=new URL(route.request().url()).searchParams;return route.fulfill({json:{...location(),latitude:Number(q.get('lat')),longitude:Number(q.get('lng'))}})});
   await page.goto(base,{waitUntil:'networkidle'});await openLocation(page,width);
   await page.getByRole('button',{name:/Use My Current Location/}).click();
   if(width===390){await page.waitForTimeout(400);expect(requests).toBe(0);await context.setGeolocation({latitude:19.2801,longitude:72.8601,accuracy:35})}
   try {await expect.poll(async()=>(await stored(page))?.city,{timeout:18000}).toBe('Mira-Bhayandar');} catch(e){console.log(JSON.stringify({width,requests,trace:await page.evaluate(()=>window.__gpsTrace),errors,body:(await page.locator('body').innerText()).slice(-3500)}));throw e;}
   const value=await stored(page);expect(value.name).toBe('Mira-Bhayandar · Sonapur');expect(value.pincode).toBe('401107');
   const options=await page.evaluate(()=>window.__gpsOptions);expect(options[0].enableHighAccuracy).toBe(true);expect(options[0].maximumAge).toBe(0);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
   await page.screenshot({path:`${output}/gps-${width}.png`});result.push({scenario:width===390?'mobile coarse-to-precise':'desktop precise',passed:true});await context.close();
  }
  {
   const {context,page,errors}=await setup();await page.route('**/api/geocode/reverse?**',r=>r.fulfill({status:503,json:{success:false,error:'Map unavailable. Select your area manually.'}}));
   await page.goto(base,{waitUntil:'networkidle'});const before=await stored(page);await openLocation(page,390);await page.getByRole('button',{name:/Use My Current Location/}).click();
   await expect(page.getByText('Map unavailable. Select your area manually.',{exact:true})).toBeVisible();expect(await stored(page)).toEqual(before);expect(errors).toEqual([]);
   result.push({scenario:'lookup failure preserves existing selection',passed:true});await context.close();
  }
  {
   const {context,page,errors}=await setup();let release,requested=false;
   await page.route('**/api/geocode/reverse?**',async route=>{requested=true;await new Promise(resolve=>{release=resolve});await route.fulfill({json:location()}).catch(()=>{})});
   await page.goto(base,{waitUntil:'networkidle'});const before=await stored(page);await openLocation(page,390);await page.getByRole('button',{name:/Use My Current Location/}).click();
   await expect.poll(()=>requested).toBe(true);await page.keyboard.press('Escape');release();await page.waitForTimeout(250);expect(await stored(page)).toEqual(before);expect(errors).toEqual([]);
   result.push({scenario:'closing location dialog cancels pending detection',passed:true});await context.close();
  }
  {
   const {context,page,errors}=await setup();
   const id='00000000-0000-4000-8000-000000000051';const now=Math.floor(Date.now()/1000);
   const user={id,aud:'authenticated',role:'authenticated',email:'gps-qa@fasoo.invalid',app_metadata:{provider:'email',providers:['email']},user_metadata:{full_name:'GPS QA'},created_at:new Date().toISOString()};
   const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');const token=encode({alg:'HS256',typ:'JWT'})+'.'+encode({sub:id,aud:'authenticated',role:'authenticated',exp:now+3600,iat:now})+'.qa-only-invalid-signature';
   await context.routeWebSocket(/supabase\.co\/realtime\//,ws=>ws.close());
   await context.route('https://*.supabase.co/**',route=>{
    const url=route.request().url();if(url.includes('/auth/v1/token'))return route.fulfill({json:{access_token:token,refresh_token:'qa-only-invalid-refresh',token_type:'bearer',expires_in:3600,user}});
    if(url.includes('/auth/v1/user'))return route.fulfill({json:user});
    if(url.includes('/rest/v1/profiles'))return route.fulfill({json:[{id,full_name:'GPS QA',role:'customer',email:user.email,is_gold_member:false,avatar_url:null,phone_number:null}]});
    return route.fulfill({json:[]});
   });
   await context.addInitScript(()=>localStorage.setItem('fasoo_cart',JSON.stringify([{id:'nori-noodles',dishId:'nori-noodles',name:'Signature Wok Tossed Asian Noodles',restaurantName:'Nori & Noodles',price:260,quantity:1,image:'/assets/dish-nori-clean.png'}])));
   let pin='401107';await page.route('**/api/geocode/reverse?**',r=>r.fulfill({json:{...location(),pincode:pin}}));
   await page.goto(base+'/checkout',{waitUntil:'networkidle'});await page.getByRole('button',{name:'Sign In to Select Address',exact:true}).click();
   const dialog=page.locator('[aria-labelledby="auth-modal-title"]');await dialog.locator('input[type=email]').fill(user.email);await dialog.locator('input[type=password]').fill('QA-only-not-a-real-password-51');await dialog.locator('button[type=submit]').click();
   await page.getByRole('button',{name:/Live Detect|Live Location/}).first().click();
   await expect.poll(()=>page.locator('input').evaluateAll(inputs=>inputs.some(i=>i.value==='Mira-Bhayandar'))).toBe(true);
   await expect(page.getByPlaceholder('e.g. 400050')).toHaveValue('401107');
   const options=await page.evaluate(()=>window.__gpsOptions);expect(options[0].enableHighAccuracy).toBe(true);expect(options[0].maximumAge).toBe(0);
   result.push({scenario:'checkout uses fresh GPS and correct city/PIN with mocked account',passed:true});
   pin='';await page.getByRole('button',{name:'Fetch GPS',exact:true}).click();await expect(page.getByPlaceholder('e.g. 400050')).toHaveValue('');
   await expect(page.getByText('City detected. Please enter and confirm your delivery PIN code.',{exact:true})).toBeVisible();expect(errors).toEqual([]);
   result.push({scenario:'missing provider PIN clears old PIN and requires confirmation',passed:true});await context.close();
  }
 }finally{await browser.close();fs.writeFileSync(`${output}/gps-browser-results.json`,JSON.stringify(result,null,2))}
 console.log(JSON.stringify(result,null,2));
})().catch(e=>{console.error(e.message);process.exitCode=1});

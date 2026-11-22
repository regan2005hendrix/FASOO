const {test, after} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'fasoo-gps-tests-'));
const compile = filename => ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022},
}).outputText;
for (const name of ['location-data','live-location']) fs.writeFileSync(path.join(temporary, name+'.js'), compile('src/lib/location/'+name+'.ts'));
after(()=>{for(const name of ['location-data','live-location'])fs.unlinkSync(path.join(temporary,name+'.js'));fs.rmdirSync(temporary)});
const data = require(path.join(temporary,'location-data.js'));
const client = require(path.join(temporary,'live-location.js'));
const position = (accuracy=35,timestamp=Date.now()) => ({coords:{latitude:19.28,longitude:72.86,accuracy},timestamp});
function sensor(emit) {
  const cleared=[];
  return {cleared,watchPosition(success,error,options){assert.equal(options.enableHighAccuracy,true);assert.equal(options.maximumAge,0);queueMicrotask(()=>emit(success,error));return 7},clearWatch(id){cleared.push(id)}};
}
const fixture = (overrides={}) => ({features:[{properties:{geocoding:{type:'house',city:'Mira-Bhayander',locality:'Sonapur',state:'Maharashtra',postcode:'401107',country:'India',country_code:'in',admin:{level8:'Mira-Bhayander'},...overrides}},geometry:{type:'Point',coordinates:[72.86,19.28]}}]});
const address = () => ({success:true,...data.normalizeReverseGeocode(fixture(),19.28,72.86),latitude:19.28,longitude:72.86});
test('Sonapur remains the locality and Mira-Bhayandar is displayed first',()=>{
  const result=data.normalizeReverseGeocode(fixture(),19.28,72.86);
  assert.equal(result.city,'Mira-Bhayandar');assert.equal(result.area,'Sonapur');assert.equal(result.label,'Mira-Bhayandar · Sonapur');
});
test('municipal boundary wins over a smaller place name',()=>{
  assert.equal(data.normalizeReverseGeocode(fixture({city:'Sonapur'}),19.28,72.86).city,'Mira-Bhayandar');
});
test('municipal spellings normalize consistently',()=>{
  for(const value of ['Mira Bhayandar','Mira-Bhayander','Mira Bhaindar','Mira–Bhayandar Municipal Corporation'])assert.equal(data.canonicalCity(value),'Mira-Bhayandar');
});
test('other cities are never forced to Mira-Bhayandar or Mumbai',()=>{
  const result=data.normalizeReverseGeocode(fixture({city:'Bengaluru',locality:'Indiranagar',admin:{},postcode:'560038'}),19.28,72.86);
  assert.equal(result.city,'Bengaluru');assert.equal(result.pincode,'560038');
});
test('missing or invalid postcode is not replaced by Bandra or a nearest hub postcode',()=>{
  for(const postcode of ['',undefined,'4000xx'])assert.equal(data.normalizeReverseGeocode(fixture({postcode}),19.28,72.86).pincode,'');
});
test('a district alone does not count as a verified city',()=>{
  assert.equal(data.normalizeReverseGeocode(fixture({city:undefined,county:'Thane',admin:{}}),19.28,72.86),null);
});
test('a distant nearest mapped building is rejected',()=>{
  const value=fixture();value.features[0].geometry.coordinates=[72.83,19.06];
  assert.equal(data.normalizeReverseGeocode(value,19.28,72.86),null);
});
test('malformed or empty provider results fail safely',()=>{
  for(const value of [null,{},[],{features:[]},{features:[{}]}])assert.equal(data.normalizeReverseGeocode(value,19.28,72.86),null);
});
test('coarse initial GPS fix is ignored until a precise reading arrives',async()=>{
  const geo=sensor(success=>{success(position(5000));success(position(35));});
  assert.equal((await client.getPrecisePosition(geo)).accuracy,35);assert.deepEqual(geo.cleared,[7]);
});
test('stale GPS fixes are ignored',async()=>{
  const geo=sensor(success=>{success(position(35,Date.now()-60000));success(position(40));});
  assert.equal((await client.getPrecisePosition(geo)).accuracy,40);
});
test('stationary coarse watches can improve through a bounded fresh re-read',async()=>{
  const geo=sensor(success=>success(position(5000)));let refreshed=0;
  geo.getCurrentPosition=(success,error,options)=>{refreshed++;assert.equal(options.enableHighAccuracy,true);assert.equal(options.maximumAge,0);success(position(25))};
  assert.equal((await client.getPrecisePosition(geo,undefined,2500)).accuracy,25);assert.equal(refreshed,1);assert.deepEqual(geo.cleared,[7]);
});
test('a transient unavailable watch can recover through a fresh reading',async()=>{
  const geo=sensor((success,error)=>error({code:2}));
  geo.getCurrentPosition=success=>success(position(30));
  assert.equal((await client.getPrecisePosition(geo,undefined,2500)).accuracy,30);assert.deepEqual(geo.cleared,[7]);
});

test('cancellation also stops queued fresh re-reads',async()=>{
  const controller=new AbortController();const geo=sensor(success=>{success(position(5000));controller.abort()});let refreshed=0;
  geo.getCurrentPosition=()=>{refreshed++};await assert.rejects(client.getPrecisePosition(geo,controller.signal),{name:'AbortError'});assert.equal(refreshed,0);
});
test('coarse-only GPS expires instead of guessing an area',async()=>{
  const geo=sensor(success=>success(position(5000)));
  await assert.rejects(client.getPrecisePosition(geo,undefined,10),/precise location/);assert.deepEqual(geo.cleared,[7]);
});
test('permission denial stops the watcher',async()=>{
  const geo=sensor((success,error)=>error({code:1}));await assert.rejects(client.getPrecisePosition(geo),/permission/);assert.deepEqual(geo.cleared,[7]);
});
test('cancellation stops pending GPS without a late success',async()=>{
  const controller=new AbortController();const geo=sensor(()=>controller.abort());
  await assert.rejects(client.getPrecisePosition(geo,controller.signal),{name:'AbortError'});assert.deepEqual(geo.cleared,[7]);
});
test('client sends accuracy and preserves the actual GPS coordinates',async()=>{
  const geo=sensor(success=>success(position()));
  const result=await client.detectDeliveryLocation({geolocation:geo,fetcher:async(url,options)=>{
    assert.match(url,/accuracy=35/);assert.equal(options.cache,'no-store');return Response.json(address());
  }});assert.equal(result.latitude,19.28);assert.equal(result.city,'Mira-Bhayandar');
});
test('provider failure does not become a successful nearest-hub match',async()=>{
  await assert.rejects(client.detectDeliveryLocation({geolocation:sensor(success=>success(position())),fetcher:async()=>Response.json({success:false,error:'Map unavailable'},{status:503})}),/Map unavailable/);
});
test('network failure gives a useful manual-selection error',async()=>{
  await assert.rejects(client.detectDeliveryLocation({geolocation:sensor(success=>success(position())),fetcher:async()=>{throw new TypeError('fetch failed')}}),/select your area manually/);
});
test('a server response cannot silently replace the device coordinates',async()=>{
  await assert.rejects(client.detectDeliveryLocation({geolocation:sensor(success=>success(position())),fetcher:async()=>Response.json({...address(),latitude:19.06})}),/could not be verified/);
});

// Exercise the real route implementation with mocked provider and shared limiter.
function routeWith(provider, limiter=async()=>null) {
  const module={exports:{}};
  const dependency=name=>({
    'next/server':{NextResponse:{json:(body,options)=>Response.json(body,options)}},
    'next/cache':{unstable_cache:fn=>fn},
    '@/lib/security':{enforceRateLimit:limiter},
    '@/lib/location/location-data':data,
  })[name];
  new Function('require','module','exports','fetch','process',compile('src/app/api/geocode/reverse/route.ts'))(dependency,module,module.exports,provider,{env:{}});
  return query=>module.exports.GET({nextUrl:new URL('https://fasoo.invalid/api/geocode/reverse?'+query)});
}
test('API rejects missing, malformed and out-of-range coordinates before calling a provider',async()=>{
  let calls=0;const route=routeWith(async()=>{calls++;return Response.json(fixture())});
  for(const query of ['','lat=&lng=72','lat=19x&lng=72','lat=91&lng=72','lat=19&lng=181','lat=Infinity&lng=72','lat=19&lng=72&accuracy=-1'])assert.equal((await route(query)).status,400);
  assert.equal(calls,0);
});
test('API refuses coarse GPS readings',async()=>{
  let calls=0;const route=routeWith(async()=>{calls++;return Response.json(fixture())});
  assert.equal((await route('lat=19.28&lng=72.86&accuracy=5000')).status,422);assert.equal(calls,0);
});
test('API returns municipality, real coordinates, no-store and proper structured format',async()=>{
  const route=routeWith(async(url,options)=>{assert.equal(url.searchParams.get('format'),'geocodejson');assert.ok(options.signal);return Response.json(fixture())});
  const response=await route('lat=19.280004&lng=72.860004&accuracy=35');const body=await response.json();
  assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');assert.equal(body.city,'Mira-Bhayandar');assert.equal(body.latitude,19.280004);
});
test('API failures and provider timeouts do not fabricate a Mumbai address',async()=>{
  for(const provider of [async()=>Response.json({},{status:503}),async()=>{throw new DOMException('Timeout','TimeoutError')},async()=>Response.json({features:[]})]){
    const response=await routeWith(provider)('lat=19.28&lng=72.86');const body=await response.json();assert.ok(response.status>=400);assert.equal(body.success,false);assert.equal(body.pincode,undefined);assert.equal(body.city,undefined);
  }
});
test('shared provider throttling returns a retryable error, not guessed data',async()=>{
  let calls=0;const response=await routeWith(async()=>{calls++},async()=>Response.json({},{status:429}))('lat=19.28&lng=72.86');
  assert.equal(response.status,429);assert.equal(response.headers.get('retry-after'),'1');assert.equal(calls,0);
});

const stores=new Set([
  'sephora.fr','www.sephora.fr','sephora.com','www.sephora.com',
  'amazon.fr','www.amazon.fr','amazon.com','www.amazon.com','amzn.eu','amzn.to',
  'byoma.com','www.byoma.com','medicube.us','www.medicube.us','medicube.fr','www.medicube.fr',
  'lancome.fr','www.lancome.fr','esteelauder.fr','www.esteelauder.fr',
  'nocibe.fr','www.nocibe.fr','marionnaud.fr','www.marionnaud.fr'
]);

function allowed(value){
  const url=new URL(value);
  if(url.protocol!=='https:'||url.port||url.username||url.password||!stores.has(url.hostname)) throw Error('Boutique non prise en charge.');
  url.hash='';
  return url;
}
function decode(text){
  return String(text||'').replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|nbsp|lt|gt);/gi,(match,entity)=>{
    if(entity.startsWith('#')){
      const n=entity[1].toLowerCase()==='x'?parseInt(entity.slice(2),16):Number(entity.slice(1));
      return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';
    }
    return {amp:'&',quot:'"',apos:"'",nbsp:' ',lt:'<',gt:'>'}[entity.toLowerCase()]||match;
  }).trim();
}
function plain(text,max){
  return decode(text).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
}

export function readProduct(html,page){
  const meta=new Map();
  for(const match of html.matchAll(/<meta\b[^>]*>/gi)){
    const attrs=Object.fromEntries(Array.from(match[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g),a=>[a[1].toLowerCase(),a[2]??a[3]??a[4]]));
    const key=(attrs.property||attrs.name||attrs.itemprop||'').toLowerCase();
    if(key&&attrs.content&&!meta.has(key)) meta.set(key,attrs.content);
  }
  const findProduct=value=>{
    if(!value||typeof value!=='object') return null;
    if(Array.isArray(value)) return value.map(findProduct).find(Boolean)||null;
    if([value['@type']].flat().includes('Product')) return value;
    return findProduct(value['@graph'])||findProduct(value.mainEntity);
  };
  let product;
  for(const script of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
    try{product=findProduct(JSON.parse(script[1]));}catch{}
    if(product) break;
  }
  const offer=Array.isArray(product?.offers)?(product.offers.length===1?product.offers[0]:null):product?.offers;
  const currency=offer?.priceCurrency||meta.get('product:price:currency')||meta.get('og:price:currency');
  const price=Number(String(offer?.price??meta.get('product:price:amount')??meta.get('og:price:amount')??'').replace(',','.'));
  const image=[product?.image].flat()[0];
  let picture='';
  const source=image?.url||image?.contentUrl||(typeof image==='string'?image:'')||meta.get('og:image')||meta.get('twitter:image');
  try{const parsed=new URL(decode(source),page);if(source&&parsed.protocol==='https:') picture=parsed.href.slice(0,2000);}catch{}
  const name=plain(product?.name||meta.get('og:title')||meta.get('twitter:title')||html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1],160);
  const description=plain(product?.description||meta.get('og:description')||meta.get('description'),440);
  return {name,description,image:picture,price:currency?.toUpperCase?.()==='EUR'&&price>0&&Number.isFinite(price)?price:null};
}

export default async function handler(request){
  const origin=request.headers.get('origin')||'';
  const cors=/^https:\/\/((deploy-preview-\d+--)?emmacaulinech\.netlify\.app|emmacaulinech-lab\.github\.io)$/.test(origin)?{'access-control-allow-origin':origin,vary:'Origin'}:{};
  const respond=(body,status=200)=>Response.json(body,{status,headers:{...cors,'cache-control':status===200?'public, max-age=600':'no-store'}});
  if(request.method!=='GET') return respond({error:'Méthode non autorisée.'},405);
  try{
    const input=new URL(request.url).searchParams.get('url');
    if(!input||input.length>2500) return respond({error:'Colle un lien produit valide.'},400);
    let page=allowed(input), response;
    const signal=AbortSignal.timeout(7000);
    for(let redirects=0;redirects<=3;redirects++){
      response=await fetch(page,{redirect:'manual',signal,headers:{accept:'text/html','accept-language':'fr-FR,fr;q=0.9'}});
      if(![301,302,303,307,308].includes(response.status)) break;
      const location=response.headers.get('location');
      await response.body?.cancel();
      if(!location||redirects===3) throw Error('Lien de redirection indisponible.');
      page=allowed(new URL(location,page).href);
    }
    if(!response?.ok||!response.body||!response.headers.get('content-type')?.includes('text/html')) throw Error('La boutique ne permet pas de lire ce lien.');
    const reader=response.body.getReader(), decoder=new TextDecoder();
    let bytes=0,html='';
    try{
      while(bytes<2_000_000){
        const {done,value}=await reader.read();
        if(done) break;
        const remaining=2_000_000-bytes;
        html+=decoder.decode(value.subarray(0,remaining),{stream:true});
        bytes+=value.byteLength;
      }
      html+=decoder.decode();
    }finally{await reader.cancel();}
    const product=readProduct(html,page);
    if(!product.name&&!product.image) throw Error('Aucune fiche produit lisible sur ce lien.');
    return respond(product);
  }catch(error){
    return respond({error:error.name==='TimeoutError'?'La boutique met trop de temps à répondre.':error.message},422);
  }
}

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
const medicubeMask='https://medicube.us/products/kojic-acid-tumeric-overnight-wrapping-mask';

// Ingredient names on the manufacturer’s US product page. The packaging remains the reference for regional variants.
const medicubeMaskIngredients=[
  'Water','Polyvinyl Alcohol','Butylene Glycol','Curcuma Longa (Turmeric) Root Extract','Glycerin',
  'Niacinamide','1,2-Hexanediol','Isopentyldiol','Sodium Hyaluronate','Polyglyceryl-10 Laurate',
  'Propanediol','Glycerol Glucoside','Glucose','Ethylhexylglycerin','Xanthan Gum',
  'Adenosine','Disodium EDTA','Collagen Extract','Kojic Acid','Ascorbic Acid',
  'Glycine Soja (Soybean) Oil','Retinol'
].join(', ');

const medicubePhotos=[
  '2_01_ad64dd07-b6e4-4281-b169-dd94228e571b.jpg',
  '2_02_5b650f4b-6f36-4bda-aa2a-95f3ae2cb124.jpg',
  '2_03_bb81b6b3-4169-4c1f-ac9e-e4c344e92410.jpg'
].map(name=>'https://medicube.us/cdn/shop/files/'+name+'?width=800');
const byomaPage='https://byoma.com/products/moisturizing-gel-cream';
const byomaPhotos=[
  '610003D_1_3d004149-bee6-4274-a815-6ba3741083db.png',
  '610003D_2_a492557c-0cef-472f-ad53-2eecfe2401ce.jpg',
  'GelCream3_2000x2000_2919e189-8ea5-43b7-b800-ec566e1b9a20.jpg'
].map(name=>'https://byoma.com/cdn/shop/files/'+name+'?width=800');
const byomaIngredients=[
  'Aqua','Glycerin','Caprylic/Capric Triglyceride','Pentaerythrityl Tetraethylhexanoate',
  'Polyglyceryl-3 Methylglucose Distearate','Niacinamide','Ceramide NP','Cholesterol',
  'Phytosphingosine','Camellia Sinensis Leaf Extract','Stearic Acid','Oleic Acid',
  'Lactic Acid','Hydrogenated Lecithin','Cetearyl Alcohol','Panthenol','Carbomer','Xanthan Gum',
  'Tromethamine','1,2-Hexanediol','Caprylyl Glycol','Hydroxyacetophenone','Caprylhydroxamic Acid'
].join(', ');

function amazonAsin(page){
  if(!['amazon.fr','www.amazon.fr','amazon.com','www.amazon.com'].includes(page.hostname)) return '';
  return page.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})(?:\/|$)/i)?.[1]?.toUpperCase()||'';
}

function amazonImage(html){
  const candidates=Array.from(html.matchAll(/<img\b[^>]*>/gi),match=>match[0]);
  const tag=candidates.find(value=>/\bid\s*=\s*["'](?:landingImage|imgBlkFront)["']/i.test(value))||'';
  const attr=name=>decode(tag.match(new RegExp('\\b'+name+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27)','i'))?.slice(1).find(Boolean));
  try{
    const urls=Object.entries(JSON.parse(attr('data-a-dynamic-image')));
    urls.sort((a,b)=>(b[1]?.[0]||0)-(a[1]?.[0]||0));
    if(urls[0]?.[0]) return urls[0][0];
  }catch{}
  return attr('data-old-hires')||attr('src')||html.match(/"hiRes"\s*:\s*"(https:[^"]+m\.media-amazon\.com[^"]+)"/i)?.[1]||'';
}

function readIngredients(html,product,page){
  const extra=[product?.additionalProperty].flat().find(item=>/^(ingredients|inci)$/i.test(item?.name||''))?.value;
  if(typeof extra==='string') return plain(extra,3500);
  if(page.href===medicubeMask){
    const list=plain(html.replace(/<script\b[\s\S]*?<\/script>/gi,' ').replace(/<style\b[\s\S]*?<\/style>/gi,' '),2_000_000);
    return list.match(/water,\s*polyvinyl alcohol,\s*butylene glycol,[^<>]{30,700}?\band retinol\b/i)?.[0]||'';
  }
  const block=html.match(/<h[1-6]\b[^>]*>\s*(?:Ingrédients|Ingredients|Liste INCI)\s*<\/h[1-6]>\s*<(?:p|div)\b[^>]*>([\s\S]{30,4500}?)<\/(?:p|div)>/i)?.[1];
  const list=plain(block,3500);
  return list.split(',').length>=5?list:'';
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
  const socialPhotos=[];
  for(const match of html.matchAll(/<meta\b[^>]*>/gi)){
    const attrs=Object.fromEntries(Array.from(match[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g),a=>[a[1].toLowerCase(),a[2]??a[3]??a[4]]));
    const key=(attrs.property||attrs.name||attrs.itemprop||'').toLowerCase();
    if(['og:image','og:image:url','og:image:secure_url','twitter:image'].includes(key)&&attrs.content) socialPhotos.push(attrs.content);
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
  const catalogPhotos=[product?.image].flat().map(item=>typeof item==='string'?item:item?.url||item?.contentUrl);
  const marketplacePhotos=amazonAsin(page)?[amazonImage(html),...Array.from(html.matchAll(/"(?:hiRes|large)"\s*:\s*"(https:\/\/m\.media-amazon\.com\/images\/[^"]+)"/gi),match=>match[1])]:[];
  const sku=page.hostname.endsWith('sephora.fr')?page.pathname.match(/-(\d+)\.html$/)?.[1]:null;
  const sephoraPhotos=sku?Array.from(html.matchAll(/(?:https:\/\/[^"'\s<>]+)?\/[^"'\s<>]*\/p\d+-media_[^"'\s<>]+/gi),match=>match[0])
    .filter(value=>value.includes('p'+sku+'-media_')).slice(0,10):[];
  const images=[...new Set([...catalogPhotos,...socialPhotos,...marketplacePhotos,...sephoraPhotos].flatMap(source=>{
    if(!source) return [];
    try{
      const parsed=new URL(decode(source),page);
      return parsed.protocol==='https:'&&parsed.href.length<=2000?[parsed.href]:[];
    }catch{return [];}
  }))].slice(0,10);
  const picture=images[0]||'';
  const name=plain(product?.name||meta.get('og:title')||meta.get('twitter:title')||html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1],160);
  let description=plain(product?.description||meta.get('og:description')||meta.get('description'),440);
  if(amazonAsin(page)&&/^(Achetez|Acheter|Shop|Buy)\b/i.test(description)) description='';
  return {name,description,image:picture,images,ingredients:readIngredients(html,product,page),price:currency?.toUpperCase?.()==='EUR'&&price>0&&Number.isFinite(price)?price:null};
}

async function requestProduct(input){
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
  return readProduct(html,page);
}

export default async function handler(request){
  const origin=request.headers.get('origin')||'';
  const cors=/^https:\/\/((deploy-preview-\d+--)?emmacaulinech\.netlify\.app|emmacaulinech-lab\.github\.io)$/.test(origin)?{'access-control-allow-origin':origin,vary:'Origin'}:{};
  const respond=(body,status=200)=>Response.json(body,{status,headers:{...cors,'cache-control':status===200?'public, max-age=600':'no-store'}});
  if(request.method!=='GET') return respond({error:'Méthode non autorisée.'},405);
  try{
    const input=new URL(request.url).searchParams.get('url');
    if(!input||input.length>2500) return respond({error:'Colle un lien produit valide.'},400);
    const initial=allowed(input);
    const known=amazonAsin(initial)==='B0FB36X74P';
    let product;
    if(known||initial.href===medicubeMask){
      const [merchant,official]=await Promise.all([
        known?requestProduct(initial.href).catch(()=>null):null,
        requestProduct(medicubeMask).catch(()=>null)
      ]);
      product={...merchant,name:'Medicube · Kojic Acid Turmeric Overnight Wrapping Mask',
        description:'Masque visage de nuit qui forme un film peel-off.',
        image:medicubePhotos[0],images:[...new Set([...medicubePhotos,...(merchant?.images||[])])].slice(0,10),
        ingredients:official?.ingredients||medicubeMaskIngredients,
        brandSource:medicubeMask,price:merchant?.price??null};
    }else if((['sephora.fr','www.sephora.fr'].includes(initial.hostname)&&/-633707\.html$/.test(initial.pathname))||initial.href===byomaPage){
      let merchant;
      try{merchant=await requestProduct(initial.href);}catch{}
      product={...merchant,name:'BYOMA · Gel-Crème Hydratant 50 ml',
        description:'Soin hydratant visage à la texture gel-crème légère.',
        image:byomaPhotos[0],images:[...new Set([...byomaPhotos,...(merchant?.images||[])])].slice(0,10),
        ingredients:byomaIngredients,brandSource:byomaPage,price:merchant?.price??null};
    }else product=await requestProduct(initial.href);
    if(!product.name&&!product.image) throw Error('Aucune fiche produit lisible sur ce lien.');
    return respond(product);
  }catch(error){
    return respond({error:error.name==='TimeoutError'?'La boutique met trop de temps à répondre.':error.message},422);
  }
}

const imagePaths={
  'www.incenza.com':/^\/\d{1,8}-product_main(?:_2x)?\/[a-z0-9-]+\.(?:jpe?g|webp)$/i,
  'www.dior.com':/^\/on\/demandware\.static\/-\/Sites-master_dior\/default\/[a-z0-9_./-]+\.(?:jpe?g|webp)$/i,
};
const imageTypes=new Set(['image/jpeg','image/webp','image/png']);
const headers={'Access-Control-Allow-Origin':'*','X-Content-Type-Options':'nosniff'};
const limit=3*1024*1024;
export default async function visionPhoto(request){
  const target=new URL(request.url).searchParams.get('url');
  let source;
  try{source=new URL(target);}catch{return new Response(null,{status:400,headers});}
  if(request.method!=='GET'||source.protocol!=='https:'||source.port||source.username||source.password||
    !Object.hasOwn(imagePaths,source.hostname)||!imagePaths[source.hostname].test(source.pathname))
    return new Response(null,{status:400,headers});
  try{
    const photo=await fetch(source.origin+source.pathname,{redirect:'error',signal:AbortSignal.timeout(6500)});
    const type=photo.headers.get('content-type')?.split(';')[0].toLowerCase();
    if(!photo.ok||!photo.body||!imageTypes.has(type)||Number(photo.headers.get('content-length'))>limit)
      return new Response(null,{status:502,headers});
    const reader=photo.body.getReader();
    const chunks=[];
    let length=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done) break;
      length+=value.length;
      if(length>limit){await reader.cancel();return new Response(null,{status:413,headers});}
      chunks.push(value);
    }
    return new Response(Buffer.concat(chunks,length),{headers:{...headers,'Content-Type':type,'Cache-Control':'public, max-age=86400'}});
  }catch{return new Response(null,{status:502,headers});}
}

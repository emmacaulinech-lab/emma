(function mountVisionWallpaper(){
  'use strict';
  const moodSheet='assets/vision-golden-hour.jpg';
  const wallpaperSizes={iphone:[1290,2796],ipad:[2048,2732],macbook:[2880,1800]};
  const moodNames=['Rose et miroir doré','Fenêtre sur Paris','Cappuccino sur satin','Plage au soleil couchant','Parfum et fleurs','Nuages dorés'];
  function mosaicTiles(cards){
    let offset=0;
    return moodNames.flatMap((name,mood)=>{
      const end=Math.round(cards.length*(mood+1)/moodNames.length);
      const tiles=[{name,mood},...cards.slice(offset,end)];
      offset=end;
      return tiles;
    });
  }

  function wallpaperImage(source,crossOrigin=false){
    return new Promise((resolve,reject)=>{
      if(!source){reject(Error('Image indisponible'));return;}
      const img=new Image();
      const timeout=setTimeout(()=>reject(Error('Image indisponible')),12000);
      img.onload=()=>{clearTimeout(timeout);resolve(img);};
      img.onerror=()=>{clearTimeout(timeout);reject(Error('Image indisponible'));};
      if(crossOrigin) img.crossOrigin='anonymous';
      img.src=source;
    });
  }

  async function downloadWallpaper(device,cards,status){
    const [width,height]=wallpaperSizes[device];
    const tiles=mosaicTiles(cards);
    status.textContent='Préparation du fond d’écran…';
    try{
      const backdrop=await wallpaperImage(moodSheet);
      let unavailable=0;
      const images=await Promise.all(tiles.map(async tile=>{
        if(Number.isInteger(tile.mood)) return backdrop;
        try{
          if(tile.image?.dataset.photo && !tile.image.getAttribute('src')){
            tile.image.loading='eager';
            await new Promise(resolve=>{
              tile.image.addEventListener('load',resolve,{once:true});
              tile.image.addEventListener('error',resolve,{once:true});
              setTimeout(resolve,1600);
            });
          }
          const source=tile.image?.getAttribute('src');
          if(!source){if(tile.image) unavailable++;return null;}
          if(source.startsWith('data:image/')) return await wallpaperImage(source);
          const host=new URL(source).hostname;
          if(host==='www.incenza.com'||host==='www.dior.com'){
            const params=new URLSearchParams({url:source});
            return await wallpaperImage('https://emmacaulinech.netlify.app/.netlify/functions/vision-photo?'+params,true);
          }
          return await wallpaperImage(source,true);
        }catch{unavailable++;return null;}
      }));

      const canvas=document.createElement('canvas');
      canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d');
      if(!ctx) throw Error('Création de l’image indisponible.');
      ctx.fillStyle='#eacbb5';ctx.fillRect(0,0,width,height);
      const columns=device==='macbook'?7:device==='ipad'?5:4;
      const rows=Math.ceil(tiles.length/columns);
      const gap=Math.round(width*.003);
      for(let row=0;row<rows;row++){
        const count=Math.min(columns,tiles.length-row*columns);
        const y=Math.round(row*height/rows), bottom=Math.round((row+1)*height/rows);
        const weights=Array.from({length:count},(_,col)=>[1.05,.83,1.2,1,.9][(row+col)%5]);
        const total=weights.reduce((sum,value)=>sum+value,0);
        let left=0;
        weights.forEach((weight,col)=>{
          const index=row*columns+col, tile=tiles[index], image=images[index];
          const x=Math.round(left);
          left+=width*weight/total;
          const w=Math.round(left)-x-gap, h=bottom-y-gap;
          if(!image){
            ctx.fillStyle='#f5dfd4';ctx.fillRect(x,y,w,h);
            ctx.fillStyle='#714a5a';ctx.textAlign='center';ctx.font=Math.min(w/11,h/6)+'px Georgia';
            ctx.fillText(tile.name,x+w/2,y+h/2,w*.88);
            return;
          }
          const mood=Number.isInteger(tile.mood);
          const sw=image.naturalWidth/(mood?3:1),sh=image.naturalHeight/(mood?2:1);
          const cw=Math.min(sw,sh*w/h),ch=Math.min(sh,sw*h/w);
          const sx=(mood?tile.mood%3*sw:0)+(sw-cw)/2, sy=(mood?Math.floor(tile.mood/3)*sh:0)+(sh-ch)/2;
          ctx.drawImage(image,sx,sy,cw,ch,x,y,w,h);
        });
      }
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.93));
      if(!blob) throw Error('Impossible de créer le fond d’écran.');
      const file=URL.createObjectURL(blob), link=document.createElement('a');
      link.href=file;link.download='vision-board-'+device+'.jpg';link.click();
      setTimeout(()=>URL.revokeObjectURL(file),60000);
      status.textContent=unavailable?unavailable+' photo(s) indisponible(s) ont été remplacées par leur titre.':'Fond d’écran prêt.';
    }catch(error){status.textContent=error.message||'Téléchargement indisponible.';}
  }


  function enhanceBoard(){
    const board=document.querySelector('.care-workspace .care-golden');
    if(!board||board.querySelector('.care-wallpaper')) return;
    let mosaic=board.querySelector('.care-mosaic');
    if(!mosaic){
      mosaic=document.createElement('div');
      mosaic.className='care-mosaic';
      board.append(mosaic);
    }
    const cards=[...mosaic.querySelectorAll('button.care-mosaic-tile')].map(node=>({
      node,name:node.getAttribute('aria-label')||'',image:node.querySelector('img')
    }));
    const details=document.createElement('details');
    details.className='care-wallpaper';
    const title=document.createElement('summary');
    title.textContent='Télécharger en fond d’écran';
    const toolbar=document.createElement('div');
    toolbar.className='care-toolbar';
    const status=document.createElement('div');
    status.setAttribute('role','status');
    details.append(title,toolbar,status);
    for(const [device,label] of [['iphone','iPhone'],['ipad','iPad'],['macbook','MacBook']]){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=label;
      button.onclick=async()=>{
        const controls=[...toolbar.querySelectorAll('button')];
        controls.forEach(control=>{control.disabled=true;});
        try{await downloadWallpaper(device,cards,status);}
        finally{controls.forEach(control=>{control.disabled=false;});}
      };
      toolbar.append(button);
    }
    mosaic.before(details);
    const fragment=document.createDocumentFragment();
    for(const tile of mosaicTiles(cards)){
      if(tile.node){fragment.append(tile.node);continue;}
      const item=document.createElement('div');
      item.className='care-mosaic-tile care-mood';
      item.setAttribute('role','img');
      item.setAttribute('aria-label',tile.name);
      item.style.setProperty('--mood-x',tile.mood%3*50+'%');
      item.style.setProperty('--mood-y',Math.floor(tile.mood/3)*100+'%');
      fragment.append(item);
    }
    mosaic.append(fragment);
  }

  const observer=new MutationObserver(enhanceBoard);
  observer.observe(document.documentElement,{childList:true,subtree:true});
  enhanceBoard();
})();

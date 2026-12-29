const b64=r=>{let s='';for(let i=0;i<r.length;i+=32768)s+=String.fromCharCode.apply(null,r.subarray(i,i+32768));return btoa(s)}
if (single) {
  const all=ids.map(id=>F(id)), cols=Math.min(all.length,6)
  const h=Math.max(...all.map(s=>s.height))
  let x=0, width=0
  const places=all.map((s,i)=>{if(i%cols===0)x=0; const at={x,y:Math.floor(i/cols)*(h+12)}; x+=s.width+12; width=Math.max(width,x-12); return at})
  const sheet=figma.createFrame(); all[0].parent.appendChild(sheet); sheet.x=-200000
  sheet.resize(width, Math.ceil(all.length/cols)*(h+12)-12)
  sheet.fills=[{type:'SOLID',color:{r:.53,g:.53,b:.53}}]
  all.forEach((s,i)=>{const c=s.clone(); sheet.appendChild(c); c.x=places[i].x; c.y=places[i].y})
  const opts={format:'PNG'}
  if(ids.length>3) opts.constraint={type:'WIDTH',value:Math.min(2400,Math.round(sheet.width*.6))}
  return {png:b64(await sheet.exportAsync(opts)),width:sheet.width}
}
const want=ids, out=[]
for(const p of figma.root.children){
  const num=p.name.split(' ')[0]
  if(!/^\d\d$/.test(num) || num==='00' || (want.length && !want.includes(num))) continue
  for(const f of p.findAll(n=>n.type==='FRAME'&&/^[A-Z]+-\d+ /.test(n.name)))
    out.push([(p.name.includes('Темна')?'dark-':'')+f.name.split(' ')[0], b64(await f.exportAsync({format:'PNG'}))])
}
return {images:out}

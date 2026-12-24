const out={}
for(const p of figma.root.children) if(/^\d\d /.test(p.name)&&!/^00 |Темна/.test(p.name)) for(const n of p.findAll(n=>n.type==='FRAME'&&/^[A-Z]+-\d+ /.test(n.name))){
  const r=await n.exportAsync({format:'SVG'}); out[n.name.split(' ')[0]]=typeof r==='string'?r:new TextDecoder().decode(r)}
for(const n of figma.root.findAll(n=>n.name==='__alt')){const r=await n.exportAsync({format:'SVG'}); out['alt '+n.id]=typeof r==='string'?r:new TextDecoder().decode(r)}
return out

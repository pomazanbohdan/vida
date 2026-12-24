const out=[]
for(const p of figma.root.children.filter(p=>/^0[1-9] /.test(p.name))){
 const screens=p.findAll(n=>n.type==='FRAME'&&/^[A-Z]+-\d+ /.test(n.name))
 const top=p.children.map(c=>c.absoluteBoundingBox)
 const ox=Math.min(...top.map(b=>b.x)), oy=Math.min(...top.map(b=>b.y))
 for(const s of screens){
  const sb=s.absoluteBoundingBox, hs=[]
  const add=(n,kind,label)=>{const b=n.absoluteBoundingBox; const x=b.x-sb.x,y=b.y-sb.y; if(x<sb.width&&y<sb.height) hs.push({k:kind,l:label,r:[x,y,Math.min(b.width,sb.width-x),Math.min(b.height,sb.height-y)].map(Math.round)})}
  const txt=n=>(n.type==='TEXT'?[n]:n.findAll(c=>c.type==='TEXT')).map(t=>t.characters)
  const icn=n=>n.mainComponent?.name.split('/')[1]?.split(' ')[0]
  const walk=n=>{
   const m=n.name
   if(n.type==='INSTANCE'&&n.mainComponent?.name.startsWith('Icon/')){ let a=n.parent; while(a&&a!==s){ if(/^(Header|Pane header|Composer|Editor toolbar)$/.test(a.name)||/^Control /.test(a.name)){add(n,'icon',icn(n));break} a=a.parent } if(a===s&&s.name.startsWith('WIN'))add(n,'icon',icn(n)); return }
   if(m.startsWith('Button ')) add(n,'button',txt(n)[0])
   else if(m.startsWith('Row ')&&m!=='Row Web') add(n,'row',txt(n)[0])
   else if(/^(Tab|Nav) /.test(m)) add(n,'nav',m.slice(4))
   else if(m==='Persona'||m==='Persona switcher') add(n,'persona','persona')
   else if(m==='Space picker') add(n,'space','space')
   else if(m==='Segmented') n.children.forEach(c=>add(c,'seg',txt(c)[0]))
   else if(m.startsWith('Chip ')) add(n,'chip',txt(n)[0])
   else if(m.startsWith('Card ')) add(n,'card',txt(n)[0])
   else if(m.startsWith('Control ')) add(n,'control',m.slice(8))
   else if(m==='Linked resource') add(n,'link',txt(n)[0])
   ;(n.children||[]).forEach(walk)}
  s.children.forEach(walk)
  out.push({id:s.name.split(' ')[0],name:s.name,page:p.name,x:Math.round(sb.x-ox),y:Math.round(sb.y-oy),w:Math.round(sb.width),h:Math.round(sb.height),hs})
 }
}
return out

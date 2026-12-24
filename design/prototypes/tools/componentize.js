const pages=figma.root.children.filter(p=>/^(0[1-9]|10) /.test(p.name))
const lib=figma.createPage(); lib.name='00 Компоненти'
const vars={}; for(const v of figma.variables.getLocalVariables()) vars[v.id]=v.name
const paint=a=>(a||[]).filter(p=>p.visible!==false).map(p=>vars[p.boundVariables?.color?.id]||(p.color?[p.color.r,p.color.g,p.color.b].map(x=>x.toFixed(2)).join():p.type)).join('+')
const isIcon=n=>n.type==='FRAME'&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(n.name)&&n.children.length>0&&n.children.every(c=>c.type==='VECTOR')
const iconColor=n=>{const v=n.children[0];return paint(v.strokes)||paint(v.fills)||'none'}
// icons
const icons={}; let ix=0,iy=0,nIcon=0
for(const p of pages){
  for(const n of p.findAll(isIcon)){
    const par=n.parent; if(!par||par.type==='COMPONENT')continue
    const key=`${n.name} ${Math.round(n.width)} ${iconColor(n)}`
    if(!icons[key]){const cl=n.clone(); lib.appendChild(cl); const c=figma.createComponentFromNode(cl); c.name='Icon/'+key; c.x=(nIcon%12)*48; c.y=Math.floor(nIcon/12)*48; icons[key]=c; nIcon++}
    const i=icons[key].createInstance(); const at=par.children.findIndex(c=>c.id===n.id); par.insertChild(at,i); i.name=n.name; n.remove()
  }
}
// families
const fam=n=>{const m=n.name
 if(m.startsWith('Button '))return 'Button'
 if(m.startsWith('Row ')&&m!=='Row Web')return 'Row'
 if(m==='Notice')return 'Notice'
 if(m==='Header')return 'Header'
 if(m==='Pane header')return 'Pane header'
 if(m==='Bottom nav')return 'Bottom nav'
 if(m==='Side navigation')return 'Side navigation'
 if(m.startsWith('Message'))return 'Message'
 if(m.startsWith('Chip '))return 'Chip'
 if(m.startsWith('Card '))return 'Task card'
 if(m.startsWith('Control '))return 'Call control'
 if(m.startsWith('Participant '))return 'Call participant'
 if(['Composer','Editor toolbar','Segmented'].includes(m))return m
 return null}
const isIconInst=n=>n.type==='INSTANCE'&&n.mainComponent?.name.startsWith('Icon/')
const sig=(n,root)=>{
 if(isIconInst(n))return `I${Math.round(n.width)}:${iconColor(n)}`
 const s=[n.type,paint(n.fills),paint(n.strokes),n.cornerRadius||0,n.layoutSizingHorizontal,n.layoutSizingVertical,n.visible]
 if(n.layoutSizingHorizontal==='FIXED'&&!(root&&n.type==='TEXT'))s.push(Math.round(n.width))
 if(n.type==='TEXT')s.push(n.fontSize,n.fontWeight)
 else s.push(n.layoutMode,n.itemSpacing,n.paddingLeft,n.paddingTop,n.primaryAxisAlignItems)
 return `(${s.join('|')}${(n.children||[]).map(c=>sig(c)).join('')})`}
const groups={}
for(const p of pages) for(const n of p.findAll(n=>n.type==='FRAME'&&!!fam(n))){
  let a=n.parent,nested=false; while(a&&a.type!=='PAGE'){if(a.type==='FRAME'&&fam(a)){nested=true;break}a=a.parent} if(nested)continue
  const f=fam(n),k=sig(n,true); ((groups[f]??={})[k]??=[]).push(n)}
const texts=n=>n.findAll(c=>c.type==='TEXT')
const tone=n=>{const f=paint(n.fills);return f.includes('dangerSoft')?'Danger':f.includes('warnSoft')?'Warning':f.includes('accentSoft')?'Selected':f.includes('surface2')?'Secondary':f.includes('surface')?'Surface':f.includes('accent')?'Primary':f.includes('danger')?'Danger':'Plain'}
const activeTab=n=>(texts(n).find(t=>paint(t.fills)==='accent'&&t.characters!=='ОК')?.characters)||'none'
const props=(f,n)=>{
 if(f==='Row')return {State:paint(n.fills)==='accentSoft'?'Selected':'Default',Subtitle:texts(n).length>1?'Yes':'No',Trailing:isIconInst(n.children.at(-1))?'Yes':'No'}
 if(f==='Button')return {Kind:{Primary:'Primary',Secondary:'Secondary',Danger:'Danger',Plain:'Text'}[tone(n)]||tone(n)}
 if(f==='Bottom nav'||f==='Side navigation')return {Active:activeTab(n)}
 if(f==='Header')return {Type:n.findOne(c=>c.name==='arrow-left')?'Back':'App',Actions:String(n.children.at(-1).children?.filter(isIconInst).length||0),Lines:String(texts(n).length)}
 if(f==='Message')return {Side:paint(n.fills)==='accentSoft'?'Own':'Incoming',Attachment:n.findOne(c=>c.name==='Linked resource')?'Yes':'No'}
 return {Tone:tone(n)}}
let y=Math.ceil(nIcon/12)*48+80; const report={}
for(const [f,g] of Object.entries(groups)){
  const comps=[],seen={}; let x=0,h=0,vy=y
  for(const list of Object.values(g)){
    const src=list[0]; const pr=props(f,src); const base=Object.entries(pr).map(([a,b])=>a+'='+b).join(', ')
    seen[base]=(seen[base]||0)+1
    const cl=src.clone(); lib.appendChild(cl); const c=figma.createComponentFromNode(cl)
    c.name=base+', Variant='+seen[base]; c.x=x; c.y=vy; x+=c.width+32; h=Math.max(h,c.height); if(x>2400){x=0;vy+=h+32;h=0}
    comps.push({c,list})
  }
  let set
  if(comps.length>1){set=figma.combineAsVariants(comps.map(o=>o.c),lib); set.name=f}
  else comps[0].c.name=f
  for(const {c,list} of comps) for(const n of list){
    const par=n.parent, at=par.children.findIndex(k=>k.id===n.id)
    const i=c.createInstance(); par.insertChild(at,i)
    i.name=n.name
    if(par.layoutMode==='NONE'||!par.layoutMode){i.x=n.x;i.y=n.y}
    const walk=(a,b)=>{
      if(isIconInst(a)){ if(b.mainComponent.id!==a.mainComponent.id) b.swapComponent(a.mainComponent); return }
      if(a.type==='TEXT'){ if(a.characters!==b.characters) b.characters=a.characters; return }
      (a.children||[]).forEach((k,j)=>walk(k,b.children[j]))}
    walk(n,i)
    const sh=n.layoutSizingHorizontal, sv=n.layoutSizingVertical, w=n.width, hh=n.height
    if(Math.abs(i.width-w)>0.5||Math.abs(i.height-hh)>0.5) i.resize(w,hh)
    try{i.layoutSizingHorizontal=sh; i.layoutSizingVertical=sv}catch(e){}
    n.remove()
  }
  report[f]={variants:comps.length,instances:comps.reduce((s,o)=>s+o.list.length,0)}
  y=(set?set.y+set.height:comps[0].c.y+comps[0].c.height)+80
}
return {icons:nIcon,report}

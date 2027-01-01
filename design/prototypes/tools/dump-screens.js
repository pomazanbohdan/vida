const out=[]
const lib=figma.root.children.find(p=>p.name.startsWith('00'))
await Promise.all(['Regular','Medium','SemiBold','Bold'].map(s=>figma.loadFontAsync({family:'Geist',style:s})))
// другий стан кожного перемикача, прапорця й радіо: прототип накладає його поверх рядка
const flip=(n,page)=>{const [,kind,state]=n.mainComponent.name.match(/^ShadItem\/(Switch|Checkbox|Radio) (On|Off)$/)
  const other=state==='On'?'Off':'On'
  // копія самого рядка: розмір і переноси ті самі, міняється лише керування та тло
  // обгортка точного розміру: інакше після заміни керування рядок вертається до ширини компонента
  const box=figma.createFrame(); page.appendChild(box); box.name='__alt'; box.x=-100000; box.fills=[]; box.resize(n.width,n.height); box.layoutMode='VERTICAL'; box.primaryAxisSizingMode='FIXED'; box.counterAxisSizingMode='FIXED'
  const i=n.clone(); box.appendChild(i)
  i.children[i.children.length-1].swapComponent(lib.findOne(c=>c.name===`Shad${kind}/${other}`))
  i.fills=lib.findOne(c=>c.name===`ShadItem/${kind} ${other}`).fills; i.layoutSizingHorizontal='FILL'
  return {kind:kind.toLowerCase(),on:state==='On',alt:box.id}}
for(const p of figma.root.children.filter(p=>/^\d\d /.test(p.name)&&!/^00 |Темна/.test(p.name))){
 const screens=p.findAll(n=>n.type==='FRAME'&&/^[A-Z]+-\d+ /.test(n.name))
 const top=p.children.map(c=>c.absoluteBoundingBox)
 const ox=Math.min(...top.map(b=>b.x)), oy=Math.min(...top.map(b=>b.y))
 for(const s of screens){
  const sb=s.absoluteBoundingBox, hs=[], tg=[]
  const id=s.name.split(' ')[0]
  const add=(n,kind,label)=>{const b=n.absoluteBoundingBox; let x=b.x-sb.x,y=b.y-sb.y; if(x>=sb.width||y>=sb.height) return
   // Apply reviewed exceptions before expansion, while the original bounds are available.
   const hit=r=>hs.push({k:kind,l:label,r:r.map(Math.round),sourceRect:[x,y,b.width,b.height].map(Math.round)})
   if(id==='TASK-08'&&kind==='card'&&x+b.width>sb.width) return hit([x,y,sb.width-x,b.height])
   if(id==='INF-15'&&kind==='row'&&['Теми','Історія для нових'].includes(label)) return hit([x,y,b.width,b.height])
   if(id==='RCV-10'&&kind==='icon'){
    if(label==='arrow-left')return hit([0,y+b.height/2-22,44,44])
    if(label==='wifi')return hit([44,y+b.height/2-22,74,44])
   }
   if(kind==='row'&&sb.height-y<24&&((id==='SPC-05'&&label==='Видалити простір')||(id==='CON-09'&&label==='Хто має доступ')))
    return hit([x,sb.height,b.width,48])
   // зона дотику не менша за 44×44, навіть якщо видимий елемент менший
   const w=Math.max(b.width,44), h=Math.max(b.height,44); x=Math.max(0,Math.min(x-(w-b.width)/2,sb.width-w)); y=Math.max(0,Math.min(y-(h-b.height)/2,sb.height-h))
   hs.push({k:kind,l:label,r:[x,y,Math.min(w,sb.width-x),Math.min(h,sb.height-y)].map(Math.round)})}
  const txt=n=>(n.type==='TEXT'?[n]:n.findAll(c=>c.type==='TEXT')).map(t=>t.characters)
  const icn=n=>n.mainComponent?.name.split('/')[1]?.split(' ')[0]
  const addIcon=n=>{ let a=n.parent; if(icn(n)==='ellipsis'){ for(let r=a;r&&r!==s;r=r.parent) if(r.name.startsWith('Row ')){add(n,'more','more');return} } while(a&&a!==s){ if(/^(Header|Pane header|Composer|Editor toolbar)$/.test(a.name)||/^Control /.test(a.name)){add(n,'icon',icn(n));break} a=a.parent } if(a===s&&s.name.startsWith('WIN'))add(n,'icon',icn(n)); return }
  const walk=n=>{
   const m=n.name
   if(n.visible===false) return
   if(n.type==='INSTANCE'&&n.mainComponent?.name.startsWith('Icon/')){ addIcon(n); return }
   if(n.type==='INSTANCE'&&/^ShadItem\/(Switch|Checkbox|Radio) /.test(n.mainComponent?.name||'')){const b=n.absoluteBoundingBox; tg.push({l:txt(n.children.find(c=>c.name==='Text')||n)[0],g:n.parent.id,r:[b.x-sb.x,b.y-sb.y,b.width,b.height],...flip(n,p)})}
   // живі поля: рядок повідомлення та ShadInput
   if(m==='Composer'){const f=n.children.find(c=>c.type==='FRAME'); if(f) add(f,'input',txt(f)[0])}
   if(m==='Field'&&n.type==='INSTANCE'){const f=n.findOne(c=>c.type==='FRAME'); if(f) add(f,'field',txt(f)[0]||'')}
   // редактор тексту: багаторядкове поле; кнопки панелі обробляє прототип
   if(n.type==='INSTANCE'&&m==='Editor'){const f=n.findOne(c=>c.name==='Area'), t=n.findOne(c=>c.name==='Editor toolbar'); add(f,'area',txt(f)[0]||''); t.children.forEach((c,i)=>add(c,'md',String(i))); return }
   if(m.startsWith('FAB ')) add(n,'fab',m)
   else if(n.type==='INSTANCE'&&m.startsWith('Message')&&!p.name.includes('Windows')){ if(n.children[0]) add(n.children[0],'msg','msg') }
   else if(m.startsWith('Button ')) add(n,'button',n.type==='FRAME'||['Message status','Attach tile'].includes(n.mainComponent?.name)?m.slice(7):txt(n)[0])
   else if(m.startsWith('Row ')&&m!=='Row Web') add(n,'row',txt(n.children.find(c=>c.name==='Text')||n)[0])
   else if(/^(Tab|Nav) /.test(m)) add(n,'nav',m.slice(4))
   else if(m==='Persona'||m==='Persona switcher') add(n,'persona','persona')
   else if(m==='Switcher'){ add(n,'space','space'); return }
   else if(m==='Space picker') add(n,'space','space')
   else if(m==='Segmented') n.children.forEach(c=>add(c,'seg',txt(c)[0]))
   else if(m.startsWith('Chip ')) add(n,'chip',txt(n)[0])
   else if(m.startsWith('Card ')) add(n,'card',txt(n)[0])
   else if(m.startsWith('Control ')) add(n,'control',m.slice(8))
   else if(m==='Linked resource') add(n,'link',txt(n)[0])
   ;(n.children||[]).forEach(walk)}
  s.children.forEach(walk)
  out.push({id:s.name.split(' ')[0],name:s.name,page:p.name,x:Math.round(sb.x-ox),y:Math.round(sb.y-oy),w:Math.round(sb.width),h:Math.round(sb.height),hs,tg,top:s.children.find(c=>c.name==="Sheet")?.y})
 }
}
return out

// Помічники для `bun run design run`: додаються перед кожним скриптом. Не посилатися на ID екранів — вони змінюються.
for(const s of ['Regular','Medium','SemiBold','Bold'])await figma.loadFontAsync({family:'Geist',style:s})
const V={};for(const v of figma.variables.getLocalVariables())V[v.name]=v
const MODE=figma.variables.getLocalVariableCollections()[0].modes.find(m=>m.name==='Light').modeId
const fill=t=>[figma.variables.setBoundVariableForPaint({type:'SOLID',color:V[t].valuesByMode[MODE]},'color',V[t])]
const LIB=figma.root.children.find(p=>p.name.startsWith('00'))
const PAGES=figma.root.children.filter(p=>p!==LIB)
const isScreen=n=>n.type==='FRAME'&&/^[A-Z]+-\d+ /.test(n.name)
const screens=()=>PAGES.flatMap(p=>p.findAll(isScreen))
const F=id=>{const s=screens().find(f=>f.name.startsWith(id+' '));if(!s)throw new Error('немає екрана '+id);return s}
const body=s=>(typeof s==='string'?F(s):s).children.find(c=>c.name==='Content'||c.name==='Sheet')
const comp=(name,variant)=>{const c=LIB.findOne(x=>x.name===name&&(x.type==='COMPONENT'||x.type==='COMPONENT_SET'));const r=variant?c?.children.find(k=>k.name===variant):c;if(!r)throw new Error('немає компонента '+name+' '+(variant||''));return r}
const icon=n=>{const c=LIB.findOne(x=>x.type==='COMPONENT'&&x.name.startsWith('Icon/'+n+' '));if(!c)throw new Error('немає значка '+n+' (див. design icons)');return c}
const texts=n=>n.findAll(t=>t.type==='TEXT')
const put=(par,node)=>{par.appendChild(node);node.layoutSizingHorizontal='FILL';return node}
const paint=(node,color)=>{for(const v of node.findAll(n=>n.type==='VECTOR')){if(v.strokes.length)v.strokes=fill(color);if(v.fills!==figma.mixed&&v.fills.length)v.fills=fill(color)}}
const text=(par,str,size=15,style='Medium',color='foreground')=>{const t=figma.createText();t.fontName={family:'Geist',style};t.characters=str;t.fontSize=size;t.fills=fill(color);return put(par,t)}
const box=(par,name,dir='VERTICAL',gap=0)=>{const f=figma.createFrame();f.name=name;f.fills=[];par.appendChild(f);f.layoutMode=dir;f.itemSpacing=gap;f.layoutSizingHorizontal='FILL';f.layoutSizingVertical='HUG';return f}
// скруглення картки з рядків
const radii=g=>{const k=g.children;k.forEach((r,i)=>{r.topLeftRadius=r.topRightRadius=i?6:22;r.bottomLeftRadius=r.bottomRightRadius=i===k.length-1?22:6})}
const heading=(c,str)=>text(c,str,13,'SemiBold','mutedForeground')
const button=(c,label,kind='Primary')=>{const i=put(c,comp('ShadButton',`Kind=${kind}, Variant=1`).createInstance());i.name='Button '+label;texts(i)[0].characters=label;return i}
const field=(c,label,value)=>{const f=put(c,comp('ShadInput').createInstance());f.name='Field';const t=texts(f);t[0].characters=label;if(t[1])t[1].characters=value;return f}
// рядок-плитка: kind 'go' зі шевроном, 'plain' без, 'danger' червоний без шеврона
const tile=(g,[ic,title,sub],kind='go')=>{const r=put(g,comp('ShadItem/Tile').createInstance());r.name='Row '+title
  const t=texts(r.findOne(n=>n.name==='Text'));t[0].characters=title;t[1].characters=sub||' ';t[1].visible=!!sub
  const lead=r.findOne(n=>n.name==='Lead');lead.children[0].swapComponent(icon(ic))
  if(kind==='danger'){t[0].fills=fill('destructive');paint(lead,'destructive')}
  if(kind!=='go')r.children[r.children.length-1].visible=false
  return r}
const tiles=(c,rows,kind)=>{const g=box(c,'Group','VERTICAL',2);for(const r of rows)tile(g,r,kind);radii(g);return g}
// перемикачі: toggles(c,'Switch'|'Radio'|'Checkbox',[[назва,увімкнено,підпис]])
const toggles=(c,kind,rows)=>{const g=box(c,'Group','VERTICAL',2);for(const [title,on,sub] of rows){const i=put(g,comp(`ShadItem/${kind} ${on?'On':'Off'}`).createInstance());i.name='Row '+title;const t=texts(i);t[0].characters=title;if(t[1]){t[1].characters=sub||'';t[1].visible=!!sub}if(i.children.length>2&&i.children[0].name!=='Text')i.children[0].visible=false}radii(g);return g}
const sheetRow=(sh,ic,label,danger)=>{const c=LIB.findOne(x=>x.type==='COMPONENT'&&x.name==='Sheet row')||(()=>{const r=figma.createComponent();r.name='Sheet row';LIB.appendChild(r);r.y=Math.max(0,...LIB.children.filter(k=>k!==r).map(k=>k.y+k.height))+40;r.layoutMode='HORIZONTAL';r.itemSpacing=12;r.fills=[];r.resize(366,42);r.primaryAxisSizingMode='FIXED';r.counterAxisSizingMode='AUTO';r.paddingTop=r.paddingBottom=11;r.paddingLeft=r.paddingRight=8;r.counterAxisAlignItems='CENTER';const i=icon('check').createInstance();r.appendChild(i);i.resize(20,20);text(r,'Дія',15,'Medium').name='Text';return r})()
  const i=c.createInstance();sh.appendChild(i);i.layoutSizingHorizontal='FILL';i.name='Row '+label;const k=i.children[0];k.swapComponent(icon(ic));k.resize(20,20);const color=danger?'destructive':'foreground';paint(k,color);const t=texts(i)[0];t.characters=label;t.fills=fill(color);return i}
const headerTitle=(s,title,sub)=>{const t=texts(s.children[0]),big=t.reduce((a,b)=>b.fontSize>a.fontSize?b:a);big.characters=title;big.fontSize=28
  const st=t[t.indexOf(big)+1];if(st&&!/Онлайн|Офлайн/.test(st.characters)){st.characters=sub||' ';st.fontSize=13;st.visible=!!sub}}
const flowOf=prefix=>{const s=screens().find(f=>f.name.startsWith(prefix+'-'));if(!s)throw new Error('немає розділу '+prefix);return s.parent}
const ISSUED={"ACT":10,"APP":25,"APR":8,"BKP":29,"CAL":37,"CALL":27,"CHL":30,"CHN":22,"CON":50,"DATA":36,"DEV":16,"FILE":22,"FRM":25,"INF":47,"MSG":66,"NAV":29,"NOTE":71,"ONB":11,"PRF":21,"RCV":17,"SET":41,"SPC":94,"TASK":101,"WEB":14,"WIN":5} // пише `bun run spec ids`
const nextId=prefix=>prefix+'-'+String(Math.max(ISSUED[prefix]||0,...screens().filter(f=>f.name.startsWith(prefix+'-')).map(f=>+f.name.split(/[- ]/)[1]))+1).padStart(2,'0')
// шаблони шукаємо за будовою, а не за ID
const template=sheet=>screens().find(s=>sheet?s.children.some(c=>c.name==='Sheet'):/^Type=Back, Actions=0, Lines=4, Variant=1/.test(s.children[0]?.mainComponent?.name||'')&&s.children.length===2&&s.children[1].name==='Content')
// новий екран розділу; ID призначається сам. after — ID, після якого стати (інакше в кінець)
const newScreen=(prefix,name,{title=name,sub='',after,fn}={})=>{const flow=flowOf(prefix),id=nextId(prefix),s=template(false).clone()
  if(after)flow.insertChild(flow.children.indexOf(F(after))+1,s);else flow.appendChild(s)
  s.name=id+' '+name;headerTitle(s,title,sub);const c=body(s);for(const k of [...c.children])k.remove();c.itemSpacing=8;fn?.(c,s);return s}
const newSheet=(prefix,name,{title=name,after,fn}={})=>{const flow=flowOf(prefix),id=nextId(prefix),s=template(true).clone()
  if(after)flow.insertChild(flow.children.indexOf(F(after))+1,s);else flow.appendChild(s)
  s.name=id+' '+name;const sh=body(s);for(const c of [...sh.children])c.remove();sheetTitle(sh,title);fn?.(sh,s);return s}
const sheetTitle=(sh,str,size=17)=>{const i=inst(sh,comp('Sheet title'));i.name='Sheet title';const t=texts(i)[0];t.fontSize=size;t.characters=str;return i}
// компоненти, що створюються один раз у бібліотеці й далі лише інстансуються
const newComp=(name,dir,gap)=>{const c=figma.createComponent();c.name=name;LIB.appendChild(c);c.x=0;c.y=Math.max(0,...LIB.children.filter(k=>k!==c).map(k=>k.y+k.height))+40;c.layoutMode=dir;c.itemSpacing=gap;c.fills=[];return c}
const ensure=(name,build)=>LIB.findOne(c=>c.type==='COMPONENT'&&c.name===name)||build()
const inst=(par,c,fillW=true)=>{const i=c.createInstance();par.appendChild(i);if(fillW)i.layoutSizingHorizontal='FILL';return i}
const plain=(c,str,size,style,color)=>{const t=text(c,str,size,style,color);return t}
// панелі: toolbar(c,[[значок,підпис]]) — дії; choiceBar(c,[[значок,підпис]],вибраний) — вибір одного
const bar=(par,kind,items,selected)=>{const i=inst(par,comp(kind,'Items='+items.length));i.name=kind
  items.forEach(([ic,label],j)=>{const b=i.children[j];b.name='Button '+label;const k=b.children[0];k.swapComponent(icon(ic));k.resize(22,22)
    const danger=kind==='Toolbar'&&ic==='trash-2', on=label===selected
    paint(k,danger?'destructive':on?'primary':'foreground');const s=b.children[1];s.characters=label;s.fills=fill(danger?'destructive':on?'primary':kind==='Toolbar'?'mutedForeground':'foreground');b.fills=on?fill('card'):[]});return i}
const toolbar=(par,items)=>bar(par,'Toolbar',items)
const choiceBar=(par,items,selected)=>bar(par,'Choice bar',items,selected)
const createButton=par=>{const c=ensure('Create button',()=>{const b=newComp('Create button','HORIZONTAL',8);b.primaryAxisSizingMode=b.counterAxisSizingMode='AUTO';b.paddingLeft=b.paddingRight=18;b.paddingTop=b.paddingBottom=14;b.cornerRadius=18;b.counterAxisAlignItems='CENTER';b.fills=fill('primary');const i=icon('plus').createInstance();b.appendChild(i);i.resize(20,20);paint(i,'primaryForeground');const t=figma.createText();t.fontName={family:'Geist',style:'SemiBold'};t.characters='Створити';t.fontSize=15;t.fills=fill('primaryForeground');b.appendChild(t);return b})
  const row=box(par,'Create','HORIZONTAL',0);row.primaryAxisAlignItems='MAX';const i=c.createInstance();row.appendChild(i);i.name='Button Створити';return row}
// рядок задачі: дотик по кружку — «done», по рядку — деталь
const taskRow=(par,title,meta,{done,priority}={})=>{const c=ensure('Task row',()=>{const r=newComp('Task row','HORIZONTAL',12);r.resize(366,56);r.primaryAxisSizingMode='FIXED';r.counterAxisSizingMode='AUTO';r.counterAxisAlignItems='CENTER';r.paddingTop=r.paddingBottom=8;r.paddingLeft=r.paddingRight=12;r.fills=fill('card')
    const k=box(r,'Control done','VERTICAL',0);k.layoutSizingHorizontal='FIXED';k.resize(28,28);k.counterAxisAlignItems=k.primaryAxisAlignItems='CENTER';const i=icon('square').createInstance();k.appendChild(i);i.resize(22,22)
    const t=box(r,'Text','VERTICAL',2);t.layoutSizingHorizontal='FILL';plain(t,'Назва',15,'Medium','foreground');plain(t,'Коли · список',12,'Medium','mutedForeground');return r})
  const i=inst(par,c);i.name='Row '+title;const t=texts(i.findOne(n=>n.name==='Text'));t[0].characters=title;t[1].characters=meta||' ';t[1].visible=!!meta
  const k=i.findOne(n=>n.name==='Control done').children[0];if(done){k.swapComponent(icon('square-check-big'));t[0].fills=fill('mutedForeground')}paint(k,done?'primary':priority||'mutedForeground');return i}
const taskGroup=(par,rows)=>{const g=box(par,'Group','VERTICAL',2);for(const [a,b,o] of rows)taskRow(g,a,b,o);radii(g);return g}
// після скрипта: сітка потоків і список екранів, де вміст не вміщується
const finish=()=>{const over=[]
  for(const p of PAGES)for(const flow of p.children.filter(c=>c.name.startsWith('Flow '))){
    if(!flow.name.includes('Desktop')){flow.children.forEach((s,i)=>{s.x=(i%6)*438;s.y=Math.floor(i/6)*940});const h=Math.ceil(flow.children.length/6)*940-96;if(flow.height!==h)flow.resize(flow.width,h)}
    for(const s of flow.children){const c=s.children?.find(k=>k.name==='Content');if(c?.children.length){const end=Math.round(Math.max(...c.children.map(k=>k.y+k.height)));if(end>c.height+1)over.push(`${s.name.split(' ')[0]} ${end}/${Math.round(c.height)}`)}}}
  return over}

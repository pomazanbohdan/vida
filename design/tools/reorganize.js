// OpenPencil adapter. Operations preserve frame IDs, including states and platform references.
const pages=figma.root.children, all=pages.flatMap(p=>p.children.filter(c=>c.name.startsWith('Flow ')).flatMap(c=>c.children).filter(n=>n.type==='FRAME'&&/^[A-Z]+-[0-9]+ /.test(n.name)))
const frames=new Map(all.map(n=>[n.name.split(' ')[0],n]))
for(const op of plan)if(all.filter(n=>n.name.split(' ')[0]===op.id).length!==1)throw Error('missing or duplicate '+op.id)
const flows=new Set(),seen=new Set(),result=[]
for(const op of plan){
  const node=frames.get(op.id), page=pages.find(p=>p.name.startsWith(op.page+' '))
  const flow=page?.children.find(c=>c.name.startsWith('Flow '))
  if(operation!=='move'&&op.op!==operation)throw Error('wrong operation')
  if(!node||!flow||seen.has(op.id)||!node.parent.name.startsWith('Flow '))throw Error('invalid source or destination '+op.id)
  seen.add(op.id)
  const state=op.op==='merge',ref=op.op==='retire'
  if(state&&(!frames.has(op.into)||frames.get(op.into).parent.id!==flow.id||op.into===op.id))throw Error('invalid state parent '+op.id)
  if(!state&&!ref&&op.op!=='move')throw Error('unknown operation')
  const label=state?'Стан '+op.into+' · ':ref?'Довідка ОС · ':''
  const name=op.id+' '+label+op.title
  if(node.parent.id===flow.id&&node.name===name)continue
  flows.add(node.parent.id);flows.add(flow.id)
  if(flow.id!==node.parent.id)flow.appendChild(node)
  node.name=name
  result.push(op.id)
}
for(const p of pages)for(const flow of p.children.filter(f=>flows.has(f.id))){
  const cols=Math.max(1,Math.floor((flow.width+48)/438))
  flow.children.forEach((s,i)=>{s.x=i%cols*438;s.y=Math.floor(i/cols)*940})
  flow.resize(flow.width,Math.max(844,Math.ceil(flow.children.length/cols)*940-96))
}
return {result,over:[]}

const col=figma.variables.getLocalVariableCollections().find(c=>c.name==='VIDA')
const dm=col.modes.find(m=>m.name==='Dark').modeId
let n=0
for(const p of figma.root.children.filter(p=>/^0[1-9] /.test(p.name))) for(const s of p.findAll(n=>n.type==='FRAME'&&/^[A-Z]+-\d+ /.test(n.name))){s.setExplicitVariableModeForCollection(col,dm);n++}
return n

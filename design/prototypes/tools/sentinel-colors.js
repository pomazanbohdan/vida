const col=figma.variables.getLocalVariableCollections()[0]; const m=col.modes.find(m=>m.name==='Light').modeId
const out=[]
figma.variables.getLocalVariables().forEach((v,i)=>{v.setValueForMode(m,{r:1/255,g:(10+i)/255,b:3/255,a:1});out.push([v.name,'#01'+(10+i).toString(16).padStart(2,'0')+'03'])})
return out

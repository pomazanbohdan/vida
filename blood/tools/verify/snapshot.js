// Plugin API access only. Blood builds the baseline and writes the files.
const variables = figma.variables.getLocalVariables()
const names = new Map(variables.map(v => [v.id, v.name]))
const paints = list => Array.isArray(list) ? list.filter(p => p.visible !== false).map(p => {
  const id = p.boundVariables?.color?.id
  if (id) return names.get(id)
  return p.color ? [p.color.r,p.color.g,p.color.b,p.opacity ?? 1] : p.type
}) : null
const component = c => c?.parent?.type === "COMPONENT_SET" ? c.parent.name + " " + c.name : c?.name
function layers(root) {
  const out = []
  function visit(n,depth) {
    if (n.type === "VECTOR") return
    const text = n.type === "TEXT"
    out.push({
      depth,visible:n.visible,type:n.type,name:n.name,
      component:n.type === "INSTANCE" ? component(n.mainComponent) : undefined,
      chars:text ? n.characters : undefined,
      rect:[n.x,n.y,n.width,n.height],
      fill:paints(n.fills),stroke:n.strokes?.length ? paints(n.strokes) : undefined,
      radius:typeof n.cornerRadius === "number" ? n.cornerRadius : undefined,
      size:text ? String(n.fontSize) : undefined,style:text ? n.fontName?.style : undefined,
      opacity:n.opacity
    })
    for (const child of n.children ?? []) visit(child,depth+1)
  }
  visit(root,0)
  return out
}
const screens = [], library = [], pages = []
for (const page of figma.root.children) {
  if (page.name.startsWith("00")) {
    for (const n of page.findAll(f => f.type === "COMPONENT"))
      library.push({name:component(n),layers:layers(n)})
    continue
  }
  const frames = page.findAll(f => f.type === "FRAME" && /^[A-Z]+-\d+ /.test(f.name))
  pages.push([page,frames])
  for (const f of frames)
    screens.push({name:f.name,page:page.name,w:f.width,h:f.height,layers:layers(f)})
}
let index = 0
for (const [page,frames] of pages) {
  await figma.setCurrentPageAsync?.(page)
  for (const frame of frames) {
    const bytes = await frame.exportAsync({format:"PNG"})
    let s = ""
    for (let i = 0; i < bytes.length; i += 32768)
      s += String.fromCharCode(...bytes.subarray(i,i+32768))
    screens[index++].png = btoa(s)
  }
}
return {screens, library, variables:variables.map(v => ({name:v.name,values:JSON.stringify(v.valuesByMode)}))}

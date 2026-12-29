// Plugin API projection for the shared searchable index.
function rows(n, depth, out) {
  if (!n.visible || n.type === "VECTOR") return
  const c = n.type === "INSTANCE" ? n.mainComponent : null
  const component = c?.parent.type === "COMPONENT_SET"
    ? c.parent.name + " " + c.name.replace(/, Variant=\d+/, "") : c?.name
  out.push([depth, n.type === "TEXT" ? '"' + n.characters.slice(0,60) + '"' : n.name,
    component ?? "", c ? texts(n).filter(t => t.visible).map(t => t.characters.slice(0,40)) : []])
  if (!c && !(depth === 1 && (n.name === "Header" || n.name === "Dock")))
    for (const child of n.children ?? []) rows(child, depth+1, out)
}
return {
  icons: LIB.findAll(n => n.type === "COMPONENT" && n.name.startsWith("Icon/")).map(n => n.name.split(" ")[0].slice(5)),
  screens: screens().map(s => {
    const layers = []
    for (const n of s.children) rows(n,1,layers)
    return {name:s.name, page:s.parent.name, texts:texts(s).filter(t => t.visible).map(t => t.characters), layers}
  })
}

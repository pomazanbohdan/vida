// OpenPencil eval exposes the live Figma Plugin API only to JavaScript.
// Return plain properties and SVG bytes. Blood owns the generated schema.
const api = figma
const svgs = new Map()
const paint = paints => {
  if (!Array.isArray(paints)) return
  const p = paints.find(x => x.visible !== false && x.type === "SOLID")
  if (!p) return
  const variable = p.boundVariables?.color
  if (variable) return api.variables.getVariableById(variable.id).name
  return [p.color.r, p.color.g, p.color.b, p.opacity ?? 1]
}

function read(node) {
  if (node.visible === false) return null
  const b = node.absoluteBoundingBox
  const raw = { name: node.name, type: node.type, bounds: [b.x, b.y, b.width, b.height] }
  const component = node.type === "INSTANCE" ? node.mainComponent : null
  const icon = component?.name.startsWith("Icon/")
  if (icon || (node.children?.length && node.children.every(x => x.type === "VECTOR"))) {
    const source = icon ? component : node
    const vector = node.findOne(x => x.type === "VECTOR")
    raw.svg = source.id
    raw.icon = icon ? component.name : null
    raw.stroke = paint(vector?.strokes)
    raw.fill = paint(vector?.fills)
    svgs.set(source.id, source)
    return raw
  }
  if (component) raw.component = component.parent.type === "COMPONENT_SET" ? component.parent.name : component.name
  raw.horizontal = node.layoutSizingHorizontal
  raw.vertical = node.layoutSizingVertical
  raw.position = node.layoutPositioning
  raw.opacity = node.opacity
  raw.fill = paint(node.fills)
  if (node.type === "TEXT") {
    raw.characters = node.characters
    raw.fontSize = node.fontSize
    raw.fontStyle = node.fontName.style
    raw.align = node.textAlignHorizontal
    return raw
  }
  raw.stroke = paint(node.strokes)
  if (raw.stroke) raw.weight = node.strokeWeight
  raw.corners = [node.topLeftRadius, node.topRightRadius, node.bottomRightRadius, node.bottomLeftRadius]
  raw.layout = node.layoutMode
  if (node.layoutMode && node.layoutMode !== "NONE") {
    raw.spacing = node.itemSpacing
    raw.padding = [node.paddingTop, node.paddingRight, node.paddingBottom, node.paddingLeft]
    raw.primary = node.primaryAxisAlignItems
    raw.counter = node.counterAxisAlignItems
  }
  if (node.children?.length) raw.children = node.children.map(read).filter(Boolean)
  return raw
}

const screens = []
for (const page of api.root.children) {
  if (!/^\d\d /.test(page.name) || /^00 |Темна/.test(page.name)) continue
  for (const frame of page.findAll(n => n.type === "FRAME" && /^[A-Z]+-\d+ /.test(n.name))) {
    screens.push(read(frame))
  }
}
const icons = {}
for (const [id, node] of svgs) {
  const svg = await node.exportAsync({ format: "SVG" })
  icons[id] = typeof svg === "string" ? svg : new TextDecoder().decode(svg)
}
return { screens, icons }

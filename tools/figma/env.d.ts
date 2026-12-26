interface FigNode {
  name: string;
  type: string;
  visible: boolean;
  width: number;
  height: number;
  characters: string;
  children?: FigNode[];
  mainComponent?: { name: string; parent?: { type: string; name: string } };
  findAll(test: (node: FigNode) => boolean): FigNode[];
  exportAsync(options: { format: "PNG" }): Promise<Uint8Array>;
}
declare const figma: {
  root: { children: FigNode[] };
  setCurrentPageAsync?(page: FigNode): Promise<void>;
};

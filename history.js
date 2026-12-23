// The current state is already stored in pages. Only store earlier and later
// states here, sharing image data with uploads and other history entries.
function mapImages(layers, convert) {
  return layers.map((l) => ({
    ...l,
    src: convert(l.src),
    original: convert(l.original),
    children: l.children ? mapImages(l.children, convert) : undefined,
  }));
}
export function packHistory(stacks, uploads) {
  const sources = new Map(uploads.map(({ src }, i) => [src, i]));
  const assets = [];
  function ref(src) {
    if (src == null) return;
    if (!sources.has(src))
      sources.set(src, uploads.length + assets.push(src) - 1);
    return sources.get(src);
  }
  function pack({ W, H, background, layers, selection, guides }) {
    return {
      W,
      H,
      background,
      guides,
      selection,
      layers: mapImages(layers, ref),
    };
  }
  const entries = stacks.map((stack) =>
    stack
      ? {
          undo: stack.past.slice(0, -1).map(pack),
          redo: stack.future.map(pack),
        }
      : null,
  );
  return { entries, assets };
}

export function unpackHistory(history, pages, uploads, valid) {
  const sources = [
    ...uploads.map((a) => a.src),
    ...(Array.isArray(history?.assets) ? history.assets : []),
  ];
  function read(index) {
    if (index == null) return;
    if (!Number.isInteger(index) || typeof sources[index] !== "string")
      throw Error("Invalid image reference");
    return sources[index];
  }
  function unpack({ W, H, background, layers, selection, guides }) {
    if (!valid(W, H) || !Array.isArray(layers))
      throw Error("Invalid history state");
    return {
      ricreates: 1,
      W,
      H,
      background,
      guides,
      selection,
      layers: mapImages(layers, read),
    };
  }
  return pages.map((page, i) => {
    const entry = history?.entries?.[i];
    if (!entry) return null;
    try {
      if (
        !Array.isArray(entry.undo) ||
        !Array.isArray(entry.redo) ||
        entry.undo.length + entry.redo.length > 39
      )
        return null;
      return {
        past: [...entry.undo.map(unpack), page],
        future: entry.redo.map(unpack),
      };
    } catch {
      return null;
    }
  });
}

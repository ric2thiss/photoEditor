# Forma

A local, browser-based photo editor built with React, Fabric.js and ONNX Runtime Web.

## Run

Use Node 22.16 or newer. Run `npm ci` and `npm run dev`, then open the localhost URL printed by Vite. Run `npm run build` for the static dist folder. Serve it at the site root over HTTP. With Chrome installed and the dev server running, use `npm test` for the browser smoke test.

## Editing

- Choose File → Open photo or project to replace the sample. Paste a bitmap or use Images to add a layer. Drag layers on the canvas, use handles to transform them, and change stacking order in Layers.
- Select a photo to adjust color and light or apply a preset. Hold the split-view button to see the ungraded layer. Remove BG works on portraits or colors similar to the top-left pixel. Color matching applies throughout the image.
- Resize includes print dimensions converted to pixels at 300 ppi. Set physical dimensions when printing. Presets do not validate visa rules, framing, or acceptance.
- Save project downloads a self-contained .forma file with layers, embedded images and grading settings. Keep this file private. Undo history is in memory only. Background removal replaces the layer pixels, so duplicate the layer first to keep an original in the saved file.
- Export creates a flattened PNG, JPEG or WebP. Transparent areas turn white in JPEG.
- Photos and project contents stay in the browser session unless downloaded. Closing or refreshing discards unsaved edits. Only the selected theme is stored in localStorage.

## Assets

- [Sample landscape from Unsplash](https://images.unsplash.com/photo-1470770841072-f978cf4d019e) under the [Unsplash License](https://unsplash.com/license).
- [MODNet](https://github.com/ZHKKKe/MODNet) by Zhang et al., [quantized ONNX weights from Xenova](https://huggingface.co/Xenova/modnet), Apache 2.0. See MODNet-LICENSE.txt. The model and runtime are served locally.


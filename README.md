# Mikasa Fine Arts Studio

A local, browser-based photo editor built with React, Fabric.js and ONNX Runtime Web.

## Run

Use Node 22.16 or newer. Run `npm ci` and `npm run dev`, then open the localhost URL printed by Vite. Run `npm run build` for the static dist folder. Serve it at the site root over HTTP. With Chrome installed and the dev server running, use `npm test` for the browser smoke test.

## Editing

- Choose File → Open photo or project to replace the sample. Paste a bitmap or use Images to add a layer. Drag layers on the canvas, use handles to transform them, and change stacking order in Layers.
- Select a photo to adjust color and light or apply a preset. Hold the split-view button to see the ungraded layer. Remove BG offers automatic object and animal segmentation, portrait matting and top-left color matching. Color matching applies throughout the image.
- Resize includes print dimensions converted to pixels at 300 ppi. Set physical dimensions when printing. Presets do not validate visa rules, framing, or acceptance.
- Save project downloads a self-contained .mikasa file (older .forma files still open) with layers, embedded images and grading settings. Keep this file private. Undo history is in memory only. New background removals preserve the original photo in the project, including hidden pixels. Export a flattened image to share a cutout without the original.
- Export creates a flattened PNG, JPEG or WebP. Transparent areas turn white in JPEG.
- Photos and project contents stay in the browser session unless downloaded. Closing or refreshing discards unsaved edits. Only the selected theme is stored in localStorage.

## Print ID sheets

Press P or choose File → Print sheet. The current visible design is repeated on 4R (4 × 6 inches) or A4. Choose copy counts for several sizes or use Fill to replace the counts with one full sheet of that size. The preview shows the centered crop. Adjust photo framing moves the crop for all sizes. Copies that do not fit flow onto additional sheets.

Download PDF for precise physical dimensions and optional dashed vector cutting guides. Images are rendered at 300 pixels per inch from the current design, so use a high-resolution source. For direct printing, choose the matching paper at 100% / Actual size, turn off headers and footers and disable fit-to-page. Standard spacing uses 3 mm outer margins and 2 mm gaps. Borderless mode requires edge-to-edge printing with expansion disabled. Check a test print with a ruler and confirm the issuing authority’s photo requirements.

## Photo backgrounds

After Remove BG, choose White, Blue, Red, a custom color, Transparent or Upload background in Refine edges. Select Apply changes. You can also switch backgrounds directly in Layers. Image backgrounds are centered and scaled to cover the canvas. Edges may be cropped. The uploaded image stays in a separate layer in the local project. Changing the background replaces that layer. Check the destination’s ID photo requirements before submitting an edited photo.

## Studio tools

- Press ? for the shortcut list. Ctrl + scroll over the workspace zooms between 1% and 1600%. Use 0 to fit, 1 for actual size and H to pan.
- L opens Select. Draw a lasso or rectangle on the active photo and copy the area or isolate its main subject. The original layer is hidden and can be shown again.
- E opens Enhance. The visible composition is resampled with high-quality browser interpolation and adjustable unsharp masking. Hidden originals remain editable. Upscaling cannot reconstruct missing detail. Large images can require substantial RAM.
- M opens Theme, including Light and Dark. U opens Shapes. G opens background removal. Auto uses a bundled 44 MB model loaded on first use. Refine edges opens after removal. Use Erase or Restore, adjust brush size and softness, and zoom with Ctrl + wheel. Ctrl + Z / Y undo and redo individual strokes. Apply changes commits the brush session. Reopen it via Remove BG → Erase & restore. Earlier project files cannot recover pixels already discarded by an older version.

## Assets

- [Silueta ONNX model](https://github.com/danielgatis/rembg/releases/download/v0.0.0/silueta.onnx) distributed by rembg, based on [U²-Net](https://github.com/xuebinqin/U-2-Net/issues/295).

- [Sample landscape from Unsplash](https://images.unsplash.com/photo-1470770841072-f978cf4d019e) under the [Unsplash License](https://unsplash.com/license).
- [MODNet](https://github.com/ZHKKKe/MODNet) by Zhang et al., [quantized ONNX weights from Xenova](https://huggingface.co/Xenova/modnet), Apache 2.0. See MODNet-LICENSE.txt. The model and runtime are served locally.






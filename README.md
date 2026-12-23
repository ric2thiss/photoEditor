# Ricreates

A local, browser-based photo editor built with React, Fabric.js and ONNX Runtime Web.

## Run

Use Node 22.16 or newer. Run `npm ci` and `npm run dev`, then open the localhost URL printed by Vite. Run `npm run build` for the static dist folder. Serve it at the site root over HTTP. With Chrome installed and the dev server running, use `npm test` for the browser smoke test.

## Editing

- Use Delete or Backspace to remove selected objects or groups. Inside a text box these keys edit characters. With a text layer selected, use Ctrl+B, Ctrl+I or Ctrl+U to format the box. The Text panel offers heading, subheading, body and signature styles, font previews, alignment, spacing, outlines and highlighting. Ten bundled Latin fonts are provided by Fontsource. See public/font-licenses.txt for license notices.

- Toggle pixel rulers with Shift+R. Drag from the top ruler for a horizontal guide or the left ruler for a vertical one. Drag an unlocked guide back off the page to remove it. Use Guides in the toolbar to enter precise positions, lock, hide or remove guides. Ctrl+semicolon toggles visibility. Visible guides snap to moving edges and centers, including when locked. Alt bypasses snapping. Guides are saved per page and excluded from exports.

- Align a single layer or group to the canvas with the six alignment buttons. While dragging, pink labels show edge gaps in canvas pixels to neighbors in the same row or column. Blue labels mark equal spacing between neighbors or at the end of a row or column.
- In Adjust, open Levels & Curves for black point, gamma and white point controls. Adjust a five-point curve for RGB or an individual color channel. The graph shows a sampled source histogram. These settings remain editable in saved projects.
- Select two or more layers to align their edges or centers in the side panel. With three or more, use Horizontal or Vertical to equalize gaps. Drag near the page center, page edges, or another object’s edges or center to snap. Hold Alt while dragging for free placement.

- In Move mode, drag from empty canvas space or Shift-click objects or layer rows to select several. Ctrl+A selects visible foreground layers. Group with Ctrl+G and ungroup with Ctrl+Shift+G. Copy with Ctrl+C, switch pages and use Ctrl+V. The side panel also has Copy and Paste buttons. Copied layers stay editable within the open project.

- Choose a preset or custom size on Home, open a project, or edit a photo. Paste, drop, or import photos in Uploads. Drag corners to resize, double-click photos to crop, and drag rows in Layers to reorder. Use the page strip to add, copy, switch or delete pages. Choose a color or transparency on Home or via Background in the toolbar. Click blank workspace to deselect. Each page retains up to 40 states including the current one, with undo and redo saved locally and in .ricreates files.
- Select a photo to adjust color and light or apply a preset. Hold the split-view button to see the ungraded layer. Remove BG offers automatic object and animal segmentation, portrait matting and top-left color matching. Color matching applies throughout the image.
- Resize includes print dimensions converted to pixels at 300 ppi. Set physical dimensions when printing. Presets do not validate visa rules, framing, or acceptance.
- Click Home in the top left or choose File → Back to Home to find recent projects. Save project (Ctrl+S) opens a dialog. Save locally updates the same browser project. Download .ricreates creates a self-contained file (older .mikasa and .forma files still open) with layers, embedded images and grading settings. Keep this file private. History may contain deleted images and text. New background removals preserve the original photo in the project, including hidden pixels. Export a flattened image to share a cutout without the original.
- Export the current page, any selection or all pages in project order. Choose PDF for one flattened document at 300 pixels per inch. PNG, JPEG and WebP downloads use a ZIP archive for multiple pages. Transparent areas turn white in JPEG.
- Projects autosave in IndexedDB on this browser and origin, including removed uploads. Use Home to reopen or delete them. Clearing browser data removes these copies. Download backups for long-term storage.

## Print ID sheets

Press P or choose File → Print sheet. The current visible design is repeated on 4R (4 × 6 inches) or A4. Choose copy counts for several sizes or use Fill to replace the counts with one full sheet of that size. The preview shows the centered crop. Adjust photo framing moves the crop for all sizes. Copies that do not fit flow onto additional sheets.

Download PDF for precise physical dimensions and optional dashed vector cutting guides. Images are rendered at 300 pixels per inch from the current design, so use a high-resolution source. For direct printing, choose the matching paper at 100% / Actual size, turn off headers and footers and disable fit-to-page. Standard spacing uses 3 mm outer margins and 2 mm gaps. Borderless mode requires edge-to-edge printing with expansion disabled. Check a test print with a ruler and confirm the issuing authority’s photo requirements.

## Photo backgrounds

After Remove BG, choose White, Blue, Red, a custom color, Transparent or Upload background in Refine edges. Select Apply changes. You can also switch backgrounds directly in Layers. Image backgrounds are centered and scaled to cover the canvas. Edges may be cropped. The uploaded image stays in a separate layer in the local project. Changing the background replaces that layer. Check the destination’s ID photo requirements before submitting an edited photo.

## Studio tools

- Press ? for the shortcut list. Ctrl + scroll over the workspace zooms between 1% and 1600%. Use 0 to fit, 1 for actual size and H to pan.
- L opens Select. Draw a lasso or rectangle on the active photo and copy the area or isolate its main subject. The original layer is hidden and can be shown again.
- E opens Enhance. Adjust sharpness and noise reduction on a photo while keeping layers editable. Upscaling cannot reconstruct missing detail.
- J opens Attire. Choose an ID size, choose an outfit to fit it automatically and use Remove ID background for a white backdrop. See [portrait fitting](ATTIRE.md). Check whether the recipient accepts edited photos.
- Upload TTF, OTF, WOFF or WOFF2 fonts up to 12 MB each. Only embed fonts you have rights to share. Text supports shadow, glow, neon and curves. Curved text straightens during editing.
- M opens Theme, including Light and Dark. U opens Shapes. G opens background removal. Auto uses a bundled 44 MB model loaded on first use. Refine edges opens after removal. Use Erase or Restore, adjust brush size and softness, and zoom with Ctrl + wheel. Ctrl + Z / Y undo and redo individual strokes. Apply changes commits the brush session. Reopen it via Remove BG → Erase & restore. Earlier project files cannot recover pixels already discarded by an older version.

## Assets

- [Silueta ONNX model](https://github.com/danielgatis/rembg/releases/download/v0.0.0/silueta.onnx) distributed by rembg, based on [U²-Net](https://github.com/xuebinqin/U-2-Net/issues/295).

- [Sample landscape from Unsplash](https://images.unsplash.com/photo-1470770841072-f978cf4d019e) under the [Unsplash License](https://unsplash.com/license).
- [MODNet](https://github.com/ZHKKKe/MODNet) by Zhang et al., [quantized ONNX weights from Xenova](https://huggingface.co/Xenova/modnet), Apache 2.0. See MODNet-LICENSE.txt. The model and runtime are served locally.






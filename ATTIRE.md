# Portrait fitting

MediaPipe [Pose Landmarker Lite](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task) is bundled as public/pose.task. The model estimates facial and shoulder landmarks locally. Use one front-facing, upper-body portrait. Check the collar before export. Tight crops, long hair and unusual poses can need manual adjustments. Remove ID background uses MODNet and sets the page background to white.

## Built-in imagegen prompts

### public/tuxedo.png

Photoreal transparent PNG isolated clothing overlay for placing onto an ID portrait. men's black tuxedo with satin lapels, black bow tie and white formal shirt. Perfectly frontal symmetrical straight level shoulders from collar to mid chest. Invisible wearer. NO person, no head neck skin mannequin hanger or background, fully transparent inside neck opening, no visible inside back collar fabric. Both shoulder tips near left and right edges, garment fills entire width at bottom cropped flush to bottom edge. Top of collar near top edge. Square frame. Studio photography.

### public/ivory.png

Photoreal transparent PNG isolated clothing overlay for placing onto an ID portrait. women's tailored ivory blazer over a dark burgundy satin scoop neck blouse. Perfectly frontal symmetrical straight level shoulders from collar to mid chest. Invisible wearer. NO person, no head neck skin mannequin hanger or background, fully transparent inside neck opening, no visible inside back collar fabric. Both shoulder tips near left and right edges, garment fills entire width at bottom cropped flush to bottom edge. Top of collar near top edge. Square frame. Studio photography.
## ID photo workflow

In Attire, open one portrait and choose 1 × 1 inch, 2 × 2 inches or 35 × 45 mm passport size. The editor centers the eyes horizontally and places them 40% down the frame. Auto-crop face repeats this for the current canvas. The page and its layers move together, so use a dedicated ID page. If detection fails, check the crop manually. This is a framing aid and does not certify compliance with any issuing authority.

Pick white, blue, red, gray or a custom color and apply the background. To print, choose Print ID sheet, select 4R or A4, then choose Copies on one sheet. The maximum accounts for margins and spacing. The individual size controls still allow mixed sizes and multiple sheets. Print at actual size.

Run the portrait regression with a front-facing test image using `node creative-test.mjs http://localhost:5198 path/to/portrait.png`.

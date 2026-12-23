# Portrait fitting

MediaPipe [Pose Landmarker Lite](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task) is bundled as public/pose.task. The model estimates facial and shoulder landmarks locally. Use one front-facing, upper-body portrait. Check the collar before export. Tight crops, long hair and unusual poses can need manual adjustments. Remove ID background uses MODNet and sets the page background to white.

## Built-in imagegen prompts

### public/tuxedo.png

Photoreal transparent PNG isolated clothing overlay for placing onto an ID portrait. men's black tuxedo with satin lapels, black bow tie and white formal shirt. Perfectly frontal symmetrical straight level shoulders from collar to mid chest. Invisible wearer. NO person, no head neck skin mannequin hanger or background, fully transparent inside neck opening, no visible inside back collar fabric. Both shoulder tips near left and right edges, garment fills entire width at bottom cropped flush to bottom edge. Top of collar near top edge. Square frame. Studio photography.

### public/ivory.png

Photoreal transparent PNG isolated clothing overlay for placing onto an ID portrait. women's tailored ivory blazer over a dark burgundy satin scoop neck blouse. Perfectly frontal symmetrical straight level shoulders from collar to mid chest. Invisible wearer. NO person, no head neck skin mannequin hanger or background, fully transparent inside neck opening, no visible inside back collar fabric. Both shoulder tips near left and right edges, garment fills entire width at bottom cropped flush to bottom edge. Top of collar near top edge. Square frame. Studio photography.

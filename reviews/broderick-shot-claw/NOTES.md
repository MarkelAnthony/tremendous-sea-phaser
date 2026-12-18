# Broderick rifle shot + claw swipe redo (pending user approval)

Made by Claude via the PixelLab API (PixMiniMax, animate from image) starting from the locked
`website/public/art/broderick/normal-master.png`, padded onto a 184x132 canvas (cheapest price tier),
first and last frame = the master so both clips start and end on his approved pose.

- Rifle shot: job e3e083bd-74a2-4ebe-b652-e6e707bac621 (frames 1,2,3,6,10,11,12,13,14,15).
  Stock to shoulder, level barrel, steady hold, baked muzzle flash, small recoil, settle. 180x128 frames
  so the barrel and flash are not clipped; origin is switched to 61.5/180 during the clip and restored after.
  Code adds a tracer coloured by bullet type, an impact burst and muzzle smoke. Damage lands when the
  tracer reaches the targeted enemy (410 ms).
- Claw swipe: job b519cda7-48a6-4c43-906c-5d35ada45598 (frames 1,2,3,6,7,8,9,10,12,13,14,15).
  Rifle held upright in the far hand, claws out of the near glove, overhead rake, chest stays to camera.
  Baked swoosh removed from two frames; rifle butt trimmed to the deck line. Code adds outlined claw
  marks on the targeted enemy. Damage at the strike frame (240 ms).
- Total spend for all attempts: 7 generations.

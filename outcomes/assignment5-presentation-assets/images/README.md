# Assignment 5 camera illustrations

These concept illustrations were generated with the built-in ImageGen tool using the [shared brief](../BRIEF.md) and the Assignment 3 style references below. Each PNG was resized from 1672 × 941 to an exact 1920 × 1080 canvas.

- [ai_ring_buffer_concept.png](../../assignment3-presentation-assets/ai_ring_buffer_concept.png)
- [ai_gecko_tracking_concept.png](../../assignment3-presentation-assets/ai_gecko_tracking_concept.png)
- [ai_setup_illustration.png](../../assignment3-presentation-assets/ai_setup_illustration.png)

## [ai_background_learning.png](ai_background_learning.png)

```text
Create a new 16:9 landscape PNG illustration for the Assignment 5 camera presentation, 1920 by 1080 pixels or larger. The supplied Assignment 3 images are style references only. Match the deep blue-black background, clean high-end 3D render, realistic dark terrarium materials, precise electric cyan contours, and sparse chartreuse highlights. Use the overhead tracking image for the terrarium geometry and rock-and-sand layout, the ring-buffer image for restrained luminous frame motifs, and the setup image for material and lighting treatment.

Illustrate a camera tracker learning and rebuilding a per-pixel background. In a single wide composition, arrange three equal-sized, perfectly top-down views of the same empty leopard gecko enclosure in a clearly legible left-to-right sequence. Keep the exact rectangular enclosure footprint and the positions of the large flat slate, rock hide, low water dish, and sparse plants fixed across all three views. The left view shows the lights switching on to warm neutral overhead enclosure light, the middle view shows cool, dim monochrome night infrared, and the right view shows gentle, pale amber dawn light from one side. The middle view should feel like a readable infrared camera image with very low color saturation. No animals are visible in the still frames.

In each lighting state, use two faint, tightly offset silhouettes of the same camera frame behind the primary view to suggest several still frames being accumulated. On each primary view put a fine, faint square sampling grid registered to the enclosure image, with a few luminous square samples laid over actual surfaces, as if the model is estimating each pixel from those still frames. Make the grid subordinate to the enclosure. Small cyan connections between states suggest that the background is rebuilt as the light changes. Give the three views enough scale and spacing to read well on a slide and preserve safe margins at all four edges. The only visible text is a short caption beneath each view, exactly “Lights on”, “Night IR”, and “Dawn”, in understated light sans-serif type. No title, extra text, numbers, logos, UI chrome, or watermark.
```

## [ai_flicker_bands.png](ai_flicker_bands.png)

### Generation prompt

```text
Create a new 16:9 landscape PNG illustration for the Assignment 5 camera presentation, 1920 by 1080 pixels or larger. The three supplied Assignment 3 images are style references only. Match the near-black navy backdrop, clean dimensional product rendering, glass and stone materials, thin electric cyan contours, and sparing chartreuse accents. Use the top-down tracking image for the camera's view of sand, a slate stone, and a cave hide, with restrained dark tones.

Build one balanced, easy-to-read composition on the continuous dark canvas. Center two large, equally sized, straight-on landscape camera-frame panels side by side. They show the exact same dim enclosure view, with the same objects at the same positions and size, and the same average scene brightness. On the left, run approximately six parallel horizontal bands of alternating brightness across the full image width, visibly affecting the sand, rock, and hide together. These are exposure bands from a PWM-dimmed LED strip seen by a rolling-shutter camera. On the right, show the result of light vertical smoothing in the detection image: uninterrupted illumination, no visible brightness bands, and recognizable rock and enclosure edges. Keep the night exposure; the right panel must not become a bright day scene or look heavily blurred.

Use one narrow, clearly identifiable LED strip with a row of tiny emitters and a compact IP camera lens above the left camera frame. A small three-pulse square waveform next to the LED strip can suggest PWM without using technical labels. A simple cyan arrow between the two frame panels with a small up-down stroke motif suggests vertical smoothing. Preserve generous slide-safe margins, with the two large frames dominating the canvas. The only visible text is “PWM flicker” under the left image and “After smoothing” under the right image, in understated light sans-serif type. No title, numerical claims, extra labels, logos, waveform axes, or watermark.
```

### Refinement prompt

```text
Edit the supplied 16:9 illustration by removing only the short glowing cyan cable that connects the white IP camera to the LED strip at the top left. Fill that small cable area with the surrounding near-black navy background. Keep a clear visual gap between the camera and the LED strip so the two read as independent devices. Preserve the full composition, size and framing, both devices, the row of luminous LED emitters and its light cone, the square waveform, both enclosure images and their exposure, the horizontal flicker bands in the left frame and clean detection view in the right frame, the cyan and lime symbols, and the exact labels “PWM flicker” and “After smoothing”. Add no elements or text. Output a landscape PNG.
```

## [ai_data_flow_hero.png](ai_data_flow_hero.png)

```text
Create a new 16:9 landscape PNG hero illustration for the Assignment 5 camera presentation, 1920 by 1080 pixels or larger. The supplied Assignment 3 images are style references only. Closely match the setup illustration's near-black navy studio background, raised isometric perspective, believable material surfaces, sharp silhouettes, electric cyan signal glow and small chartreuse highlights. Use the tracking reference for the leopard gecko's golden spotted colors and the ring-buffer reference for the cyan video-frame motif. Render it as a single cohesive product illustration on a continuous canvas.

Make a glass terrarium with one anatomically believable leopard gecko the large focal object in the left half. The terrarium has a sand floor, a flat slate, a rock hide, and a water bowl. Exactly three small IP security cameras with distinct, visible lenses form a tidy cluster around the enclosure, all aimed into it. Clearly distinguish all three cameras and keep them grouped near the enclosure. Three thin glowing cyan camera feeds converge at a small, realistic green ROCK 4C+ single-board computer with exposed connectors and a connected rectangular SATA hard disk. Depict the hard disk as a recognizable shallow metal drive with a partial platter cutaway; keep it physically beside the board. A few luminous video frames follow the camera feed to the board and terminate beside the local hard disk.

Continue the illustrated flow from the ROCK board toward a compact translucent Node-RED tile with a small motif of connected muted red squares, then toward a separate cylindrical MongoDB object with an emerald leaf mark. Use a thin continuation made of discrete cyan event-data dots to visually distinguish the information flowing to Node-RED and MongoDB from the video frames archived locally on the hard disk. Preserve the left-to-right order and let the illuminated paths quietly guide the eye. Give the objects consistent isometric lighting and generous negative space near the edges. The terrarium and gecko should remain much larger than the software symbols. Place only three short, accurately spelled labels under their corresponding objects: “ROCK 4C+”, “Node-RED”, and “MongoDB”. No heading, captions, graphic cards, boxes, port numbers, interface windows, cloud symbols, extra devices, or watermark.
```

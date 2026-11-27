# krpano Integration Directory

This folder is reserved for your licensed krpano viewer files.

## Instructions to add official krpano files:
1. Obtain your licensed copy of krpano from [krpano.com](https://krpano.com).
2. Copy the following files into this directory (`/public/krpano/`):
   - `krpano.js` (The krpano JavaScript viewer)
   - `krpano.xml` (Default project panorama XML)
   - Any krpano plugins (e.g. `gyro2.js`, `webvr.js`)
3. Enable it by adding `NEXT_PUBLIC_KRPANO_ENABLED=true` to `.env.local` and restarting `next dev`.
   (krpano is off by default, so no request for `krpano.js` is made and no 404 appears.)
4. When present, `embedpano()` will render the true multi-resolution spherical panorama.
5. In the meantime, the application provides an interactive 360° equirectangular placeholder viewer with full support for:
   - 360° horizontal dragging & pitch navigation
   - Smooth zoom controls (mousewheel, pinch & buttons)
   - Real-time spherical hotspot calculations
   - Time of day (Day / Sunset / Night) transitions
   - Floor elevation perspective changes
   - Gyroscope orientation controls

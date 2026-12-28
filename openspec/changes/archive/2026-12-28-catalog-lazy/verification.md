# Verification — catalog thumbnails
Pinned before/after Chromium network test: [run 52278372775](https://github.com/tenderfire/garage/actions/runs/52278372775). Actual local HTTP server with a 10-minute thumbnail freshness policy; no route interception (which disables browser caching). Cold isolated browser profiles, same 45 vehicles and unchanged image bytes. All three original workshop/collection paths also passed.

| Viewport | Before: thumbnails / bytes | After: thumbnails / bytes | Unseen after |
|----------|----------------------------|---------------------------|--------------|
| 390×844 | 45 / 603,936 | 12 / 145,914 | 0 |
| 844×390 | 45 / 603,936 | 8 / 97,852 | 0 |
| 820×1180 | 45 / 603,936 | 19 / 228,890 | 0 |

First catalog open on 390×844 therefore transfers 75.8% fewer thumbnail bytes. Returning to a visited page and closing/reopening the catalog caused zero additional HTTP thumbnail transfers in all viewports; the same already-loaded images may be evicted by the browser or privacy mode. One selected GLB loaded at startup, no new GLB requested before explicit model selection. No background prefetch or altered visual assets. The integrated 55-model candidate repeated the same test and transferred exactly the same numbers for the first visible page in all three viewports (job 161673800042 in [run 52278855269](https://github.com/tenderfire/garage/actions/runs/52278855269)). These are browser-network checks, not a physical phone frame-time benchmark.

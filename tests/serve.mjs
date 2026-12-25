// Run the production output in a dedicated server owned by Playwright.
import { preview } from 'vite'
await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } })

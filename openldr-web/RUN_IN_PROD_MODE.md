

# Building and Running a React Router v7 App with Vite for Production

## Local Docker

1. Run the provided run.sh script which builds the web and deploys to a docker container

2. The openldr-web container will be running internally on PORT:3000 and avalable via http://localhost:3000/


## Production

### Build for Production
1. Ensure your React Router v7 setup (`BrowserRouter`, `Routes`, `Route`) is correct and tested locally with:
   ```bash
   npm run dev
   ```
2. Build the app:
   ```bash
   npm run build
   ```
    - Outputs optimized files to the `build/` folder (minified JS, CSS, and assets).

### Deploy to Production
1. Verify the `build/` folder contains `index.html`, JS, CSS, and assets.
2. Upload `build/` to your hosting platform (e.g., Vercel, Netlify).
3. Configure the server for SPA routing (redirect all requests to `index.html`):
    - **Netlify**: Add `_redirects` in `build/`:
      ```
      /* /index.html 200
      ```
    - **Vercel**: Add `vercel.json`:
      ```json
      {
        "rewrites": [{ "source": "/:path*", "destination": "/index.html" }]
      }
      ```
    - **Nginx**: Add to config:
      ```
      location / {
        try_files $uri $uri/ /index.html;
      }
      ```
4. Deploy using your platform’s CLI (e.g., `vercel --prod`, `netlify deploy --prod`).

### Troubleshooting
- **404 on Refresh**: Ensure server redirects are set up.
- **Assets Not Loading**: Check paths and set `base: '/'` in `vite.config.js`.


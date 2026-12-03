import { defineConfig } from 'astro/config';

const site = process.env.SITE_URL || 'https://elroblecentrogeriatrico.com';

export default defineConfig({
  output: 'static',
  site,
  devToolbar: { enabled: false },
});

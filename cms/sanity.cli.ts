import { defineCliConfig } from 'sanity/cli';

export default defineCliConfig({
  api: {
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'u8dyl1k7',
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
  },
});

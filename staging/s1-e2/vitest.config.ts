import {defineConfig} from 'vitest/config';
export default defineConfig({test:{environment:'node',include:['staging/s1-e2/marketplace.test.ts']}});

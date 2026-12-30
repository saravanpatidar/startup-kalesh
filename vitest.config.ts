import { defineConfig } from 'vitest/config';

// the balance tests play hundreds of simulated shifts
export default defineConfig({ test: { testTimeout: 60000 } });

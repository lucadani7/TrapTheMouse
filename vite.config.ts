import { UserConfigFn } from 'vite';
import { overrideVaadinConfig } from './vite.generated.ts';

// Vaadin runs Vite with src/main/frontend as its root, so by default it would look for .env there.
// Point it at the project root, where .env (VITE_CLERK_PUBLISHABLE_KEY) lives.
const projectRoot = import.meta.dirname;

const customConfig: UserConfigFn = (env) => ({
  envDir: projectRoot,
  // Here you can add custom Vite parameters
  // https://vitejs.dev/config/
});

export default overrideVaadinConfig(customConfig);

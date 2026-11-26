/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  /** "1" in the single-file demo build */
  readonly VITE_PREVIEW?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}

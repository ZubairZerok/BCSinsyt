/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional. Enables AI evaluation for written/viva answers. Shipped to the browser — restrict it by HTTP referrer. */
  readonly VITE_GEMINI_API_KEY?: string;
  /** Optional. Defaults to gemini-2.5-flash. */
  readonly VITE_GEMINI_MODEL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

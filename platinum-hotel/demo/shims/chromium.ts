/** On the server Chromium prints this HTML to PDF. Here the same HTML is shown, and the phone prints it. */
export type Browser = unknown;
export const chromium = { launch: async () => ({ isConnected: () => true, newContext: async () => ({ newPage: async () => { let html = ""; return { setContent: async (h: string) => { html = h; }, pdf: async () => new TextEncoder().encode(html) }; }, close: async () => undefined }) }) };

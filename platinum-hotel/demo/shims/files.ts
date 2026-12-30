import { files } from "./runtime";
const urls = new Map<string, string>();
/** /api/files/<id> → the uploaded file kept on this device. Its storage name is found through the index filled by main.tsx. */
export const index = new Map<string, { key: string; mime: string }>();
export function fileUrl(src: string) { const id = src.split("/").pop()!.split("?")[0], x = index.get(id), b = x && [...files].find(([k]) => k.endsWith(x.key))?.[1]; if (!b) return ""; if (!urls.has(id)) urls.set(id, URL.createObjectURL(new Blob([b as BlobPart], { type: x.mime }))); return urls.get(id)!; }

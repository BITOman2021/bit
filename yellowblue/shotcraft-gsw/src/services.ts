// The five GSW services, as listed on the published "اطلب عرض سعر" poster (gsw-8).
// Notes and kickers reuse wording from each service's own poster; no new claims.
export type Service = {
  id: string;
  num: string;
  name: string;
  hero: string; // service poster
  note: [string, string]; // [plain, gold-marked]
  kicker: string;
  strip: string[]; // posters for the glide shot
  bgmStart: number; // seconds into the music, varied per reel
};

const POOL = ['gsw-1', 'gsw-2', 'gsw-3', 'gsw-4', 'gsw-5', 'gsw-6', 'chk-1', 's6-1', 's6-2', 's6-3', 's7-1', 's7-2', 's7-3', 's7-4'];
export const wallFor = (hero: string) => POOL.filter((f) => f !== hero).slice(0, 8);

export const SERVICES: Service[] = [
  { id: 'Svc01Construction', num: '01', name: 'مقاولات البناء والتشييد', hero: 'gsw-2', note: ['من', 'الأساس'], kicker: 'قبل أن تبدأ', strip: ['s6-1', 'chk-1'], bgmStart: 0 },
  { id: 'Svc02Decor', num: '02', name: 'الديكورات والصيانة العامة', hero: 'gsw-3', note: ['تصميم', 'وتنفيذ'], kicker: 'قبل أن تقرّر', strip: ['s7-2', 's7-1'], bgmStart: 20 },
  { id: 'Svc03Pools', num: '03', name: 'تصميم وإنشاء أحواض السباحة', hero: 'gsw-4', note: ['تصميم', 'وإنشاء'], kicker: 'قبل أن تصمّم حوضك', strip: ['s7-4', 'gsw-8'], bgmStart: 40 },
  { id: 'Svc04Hvac', num: '04', name: 'توريد وتركيب التكييف والتبريد', hero: 'gsw-5', note: ['توريد', 'وتركيب'], kicker: 'علامات لا تتجاهلها', strip: ['s7-1', 'gsw-8'], bgmStart: 60 },
  { id: 'Svc05Cctv', num: '05', name: 'كاميرات المراقبة وأنظمة الحماية', hero: 'gsw-6', note: ['حماية', 'متكاملة'], kicker: 'قبل أن تركّب الكاميرات', strip: ['s6-3', 'gsw-8'], bgmStart: 80 },
];

// Seçilebilir Ay araçları. Ölçüler metre, gerçek araca yakın; ön taraf -z.
// tx: tekerlek yarı açıklığı, tz: önden arkaya dingiller, tr/tw: tekerlek yarıçapı/genişliği, k: büyüklük katsayısı, pivot/ic: salıncak mafsalının yüksekliği/yarı açıklığı
import { modeller as lrv } from './araclar/lrv.js';
export const ARACLAR = [
  { id: 'lrv', bolge: 'taurus', ad: 'Ay arabası (LRV)', kunye: 'NASA, 1972', olcu: '3,1 m, 210 kg',
    bilgi: 'Apollo 17’nin elektrikli arabası. Dört tekerleğinin her birinde ayrı motor var. Vadide yaklaşık 36 kilometre yol yaptı.',
    k: 1, tx: .915, tz: [-1.145, 1.145], tr: .409, tw: .23, dis: 0, hiz: 5, hizli: 11, carp: 1.35, asar: .42, pivot: .47, ic: .52, goz: [.05, 1.80, .02], far: [.78, -1.62], ...lrv.lrv },
];

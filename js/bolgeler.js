// Bölgeler ve keşif noktaları. Yeni nokta eklemek için noktalar dizisine bir satır yeter.
// x: doğu, z: güney (bölge merkezinden metre). r: bulundu sayılma mesafesi. taban: y=0'ın yükseltisi (m, 1737,4 km küreye göre).
// Durak yerleri: Haase ve ark. (2019) denetim noktaları. kaya: kaya yoğunluğu. bak: başlangıçta aracın baktığı nokta.
export const BOLGELER = [
  { id: 'taurus', ad: 'Taurus-Littrow Vadisi', taban: -2626, kaya: .8, bak: 'splitrock', noktalar: [
    { id: 'challenger', ad: 'Challenger iniş aracı', x: 1928, z: 114, r: 30, bilgi: 'Eugene Cernan ve Harrison Schmitt 11 Aralık 1972’de buraya indi, vadide üç gün kaldı. Alt bölüm bugün hâlâ yerinde duruyor, üst bölüm onları yörüngeye geri taşıdı.' },
    { id: 'alsep', ad: 'ALSEP deney alanı', x: 1737, z: 78, r: 30, bilgi: 'Astronotların kurduğu ölçüm istasyonu. Isı akışını, sarsıntıları ve çok seyrek gazları ölçtü, nükleer pille beslenip 1977’ye kadar veri gönderdi.' },
    { id: 'steno', ad: 'Birinci durak, Steno yakını', x: 2351, z: 1145, r: 45, bilgi: 'İlk gezinin tek durağı. Astronotlar burada, yakındaki Steno Krateri’nin fırlattığı bazalt bloklarından örnek aldı.' },
    { id: 'camelot', ad: 'Camelot Krateri', x: 631, z: 271, r: 60, bilgi: 'Yaklaşık 650 metre genişliğinde. Beşinci durak kraterin güneybatı kenarındaki kaya tarlasıydı.' },
    { id: 'shorty', ad: 'Shorty Krateri ve turuncu toprak', x: -2262, z: -632, r: 45, bilgi: 'Schmitt burada turuncu toprak buldu. Rengi, yaklaşık 3,5 milyar yıl önce lav fıskiyelerinden saçılan minik volkanik cam boncuklardan geliyor.' },
    { id: 'lara', ad: 'Lara Krateri', x: -3939, z: 625, r: 60, bilgi: 'Üçüncü durak. Lee-Lincoln sarplığının hemen yanında, Güney Masifi’nden kayan açık renkli toprağın üstünde.' },
    { id: 'nansen', ad: 'Nansen, Güney Masifi’nin eteği', x: -4944, z: 2894, r: 70, bilgi: 'İkinci durak, iniş aracına kuş uçuşu 7,4 kilometre. İnsanların iniş aracından en çok uzaklaştığı yer burası.' },
    { id: 'splitrock', ad: 'Bölünmüş Kaya', x: 2738, z: -2905, r: 45, bilgi: 'Kuzey Masifi’nden yuvarlanıp parçalanan dev kaya. Yamaçta açtığı iz yörüngeden bile görünür. Altıncı durakta Schmitt bu kayanın önünde fotoğraflandı.' },
    { id: 'durak7', ad: 'Yedinci durak', x: 3220, z: -2924, r: 40, bilgi: 'Kuzey Masifi’nin eteğinde, 3 metrelik bir kayanın yanı. Astronotlar kayanın içindeki koyu damarlardan örnek kopardı.' },
    { id: 'yontu', ad: 'Yontulmuş Tepeler', x: 4938, z: -2488, r: 60, bilgi: 'Sekizinci durak. Pürüzlü, yumru yumru yüzeyi yüzünden bu adı aldı. Nasıl oluştuğu hâlâ tartışılıyor.' },
    { id: 'vanserg', ad: 'Van Serg Krateri', x: 3662, z: -1116, r: 45, bilgi: 'Dokuzuncu ve son durak. İnsanların Ay’da yaptığı son arazi çalışması burada, Aralık 1972’de yapıldı.' } ] },
];
export const bolge = id => BOLGELER.find(b => b.id === id) || BOLGELER[0];

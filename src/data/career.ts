import { AI_RACERS, type AiRacerProfile } from "./aiRacers";
import { REGION_CATALOG, REGION_TRACKS } from "./regions";
import { RACE_MODES, type RaceModeId } from "./raceModes";

export type CareerBoss = {
  id: string;
  regionId: string;
  name: string;
  title: string;
  vehicleName: string;
  color: string;
  specialRule: string;
  introduction: string;
  victoryLine: string;
  defeatLine: string;
  racer: AiRacerProfile;
};

export type CareerEvent = {
  id: string;
  regionId: string;
  regionName: string;
  stage: number;
  type: "qualifier" | "boss";
  title: string;
  summary: string;
  briefing: string;
  dialogueSpeaker: string;
  dialogue: string;
  trackId: string;
  trackName: string;
  modeId: RaceModeId;
  modeName: string;
  weather: string;
  timeOfDay: string;
  rewardStars: number;
  dependsOnEventId: string | null;
  bossId: string | null;
};

function createBoss(
  regionId: string,
  name: string,
  title: string,
  vehicleName: string,
  templateId: string,
  color: string,
  specialRule: string,
  introduction: string,
  victoryLine: string,
  defeatLine: string,
  speedAdjustment: number,
  style: Pick<
    AiRacerProfile,
    "difficulty" | "personality" | "cornerSkill" | "aggression" | "rubberBandStrength" | "errorRate" | "passSide"
  >,
): CareerBoss {
  const template = AI_RACERS.find((racer) => racer.id === templateId);
  if (!template) throw new Error(`Career boss template ${templateId} is missing.`);
  const racer = {
    ...template,
    id: `career-boss-${regionId}`,
    name,
    vehicleName,
    color,
    maxSpeedMps: template.maxSpeedMps + speedAdjustment,
    ...style,
  };
  return {
    id: `boss-${regionId}`,
    regionId,
    name,
    title,
    vehicleName,
    color,
    specialRule,
    introduction,
    victoryLine,
    defeatLine,
    racer,
  };
}

export const CAREER_BOSSES: readonly CareerBoss[] = [
  createBoss(
    "istanbul",
    "Gece Kuşu",
    "İstanbul sokaklarının efendisi",
    "Kuzgun R",
    "gece-kusu",
    "#7B8B98",
    "Rakibinin yanına sokulur, boşluk bulunca çizgiyi hızla kapatır.",
    "Boğaz'da görüşmeden önce sürüşünü görmek istiyorum. Gece başlıyor.",
    "İstanbul'un ışıkları bu kez senin yolunu gösteriyor. Anadolu'da görüşürüz.",
    "Sokakların ritmi henüz sende değil. Bir tur daha dene.",
    -5.5,
    { difficulty: "medium", personality: "balanced", cornerSkill: 0.83, aggression: 0.58, rubberBandStrength: 0.1, errorRate: 0.11, passSide: 1 },
  ),
  createBoss(
    "cappadocia",
    "Peribacası Cadısı",
    "Vadinin toprak kraliçesi",
    "Peri S",
    "peribacasi",
    "#A483C6",
    "Viraj çıkışında sert hızlanır; toprakta çizgini koru.",
    "Toz bulutuna girince virajı göremezsin. Vadinin ritmini bulabilir misin?",
    "Kapadokya'nın yolları seni kabul etti. Sıradaki bölgeye geçebilirsin.",
    "Kayaların arasındaki çizgiyi kaçırdın. Vadide bir tur daha at.",
    0.8,
    { difficulty: "medium", personality: "aggressive", cornerSkill: 0.8, aggression: 0.78, rubberBandStrength: 0.12, errorRate: 0.16, passSide: -1 },
  ),
  createBoss(
    "aegean",
    "Mercan",
    "Ege kıyılarının çizgi ustası",
    "Mercan GT",
    "mercan",
    "#E17A63",
    "Kıyı virajlarında temiz çizgi tutar; son anda sert frenlemez.",
    "Sahil virajları aceleyi affetmez. Önce ritmi yakala, sonra beni geç.",
    "Temiz sürdün. Ege'nin rüzgârı artık arkanda.",
    "Kıyı çizgisini ben kapattım. Yeniden denemek istersen buradayım.",
    0.3,
    { difficulty: "hard", personality: "balanced", cornerSkill: 0.94, aggression: 0.48, rubberBandStrength: 0.08, errorRate: 0.05, passSide: -1 },
  ),
  createBoss(
    "pamukkale",
    "Beyaz Şimşek",
    "Beyaz yollarda fren ustası",
    "Şimşek Aero",
    "beyaz-simsek",
    "#E5E6DD",
    "Fren noktalarını erken seçer ve kaygan zeminde çizgisini korur.",
    "Islak taşta her fren bir karar. Dengeyi korursan finişte görüşürüz.",
    "Pamukkale'de çizgiyi sen buldun. Yolun açık olsun.",
    "Taş zemin seni benden önce yavaşlattı. Tekrar gel.",
    0.8,
    { difficulty: "medium", personality: "cautious", cornerSkill: 0.88, aggression: 0.4, rubberBandStrength: 0.12, errorRate: 0.1, passSide: 1 },
  ),
  createBoss(
    "black-sea",
    "Poyraz Kaptan",
    "Yayla yollarının keskin pilotu",
    "Karayel RS",
    "poyraz-kaptan",
    "#3B9CA3",
    "Rakibinin yanına gelir ve uygun anda iç çizgiden atak yapar.",
    "Sis içinde farlara bakma, yolun kıvrımını hisset. Yayla seni sınayacak.",
    "Dümeni sana bırakıyorum. Anadolu yolunda adını duymaya devam edeceğim.",
    "Bu virajı ben kapattım. Bir dahaki sefere çizgini daha iyi seç.",
    1,
    { difficulty: "hard", personality: "aggressive", cornerSkill: 0.86, aggression: 0.86, rubberBandStrength: 0.07, errorRate: 0.07, passSide: -1 },
  ),
  createBoss(
    "eastern-anatolia",
    "Dağ Kartalı",
    "Yüksek geçitlerin hakimi",
    "Zirve 4x4",
    "dag-kartali",
    "#8097C3",
    "Buzlu zeminde daha az hız kaybeder; viraj girişini erken planla.",
    "Buzda gazı değil, ağırlığı yönet. Zirveye çıkan yol şimdi başlıyor.",
    "Zirve çizgisini kazandın. Doğu geçidi senin için açıldı.",
    "Buz seni çizgiden çıkardı. Dağa saygıyla tekrar gel.",
    1.1,
    { difficulty: "hard", personality: "cautious", cornerSkill: 0.98, aggression: 0.36, rubberBandStrength: 0.09, errorRate: 0.06, passSide: -1 },
  ),
  createBoss(
    "southeast",
    "Kervan Ustası",
    "Taş yolların sabırlı sürücüsü",
    "Kervan XR",
    "kervan-ustasi",
    "#C8A15B",
    "Sabit tempoyla ilerler; trafik boşluğunu acele etmeden kullanır.",
    "Dar sokakta en hızlı olan değil, en doğru yerde fren yapan kazanır.",
    "Güneydoğu yolunu temiz aldın. Kervan artık seninle ilerliyor.",
    "Çarşı geçitlerinde acele ettin. Yeniden denemeye hazırsın.",
    1,
    { difficulty: "medium", personality: "cautious", cornerSkill: 0.82, aggression: 0.3, rubberBandStrength: 0.13, errorRate: 0.12, passSide: 1 },
  ),
  createBoss(
    "ankara",
    "Anka",
    "Tulpar Kupası'nın son şampiyonu",
    "Simurg Hyper",
    "gece-kusu",
    "#D8AA55",
    "Yüksek viraj hakimiyetiyle sabit çizgi tutar; hata payı çok düşüktür.",
    "Son etapta rakibin değil, kendi sınırın karşında. Başkentte buluşalım.",
    "Kupayı hak ettin. Tulpar Prototip artık yalnızca bir araba değil, verdiğin sözün simgesi.",
    "Bu kez kupa bende kaldı. Hazır olduğunda son etabı yeniden dene.",
    0.4,
    { difficulty: "legendary", personality: "balanced", cornerSkill: 0.99, aggression: 0.82, rubberBandStrength: 0.05, errorRate: 0.03, passSide: -1 },
  ),
];

type QualifierBlueprint = {
  title: string;
  summary: string;
  briefing: string;
  dialogue: string;
  trackIndex: 0 | 1;
  modeId: RaceModeId;
};

const QUALIFIERS: Record<string, readonly QualifierBlueprint[]> = {
  istanbul: [
    {
      title: "Boğazda İlk Viraj",
      summary: "Kıyı çizgisinde ilk sürüş sınavı.",
      briefing: "Gece Kuşu seni gece etabına çağırmadan önce Boğaz yolunda kendini göster.",
      dialogue: "Yeni bir isim duydum. Boğaz'da konuşuruz.",
      trackIndex: 0,
      modeId: "classic",
    },
    {
      title: "Surların Üstünde",
      summary: "Surlar ve Vapur Yolu'nda tek tur sprint.",
      briefing: "Kısa etapta temiz bir tur at; Gece Kuşu'nun düellosuna hak kazan.",
      dialogue: "Finiş çizgisinde olacağım. Geç kalma.",
      trackIndex: 1,
      modeId: "sprint",
    },
    {
      title: "Vapur Gölgesi",
      summary: "Kıyı trafiğinde beş temiz yakın geçiş yap.",
      briefing: "Vapur iskelesine uzanan yolda boşlukları oku; acele etmeden beş yakın geçiş tamamla.",
      dialogue: "Kıyı kalabalık. Dikkatini dağıtırsan çizgiyi kaçırırsın.",
      trackIndex: 0,
      modeId: "traffic-run",
    },
    {
      title: "Neon Çizgisi",
      summary: "Surların yanındaki kısa rotayı rekor sürede bitir.",
      briefing: "Bu kez rakip yok; kendi en iyi süreni geç ve hayalet çizgini takip et.",
      dialogue: "Sokaklar sessiz. Şimdi yalnızca saatinle yarışıyorsun.",
      trackIndex: 1,
      modeId: "time-trial",
    },
    {
      title: "İki Kıta Radarı",
      summary: "Üç hız kapısında ortalamanı koru.",
      briefing: "Köprü yaklaşımında hızını topla, virajda kontrolü bırakma.",
      dialogue: "Hızını göstermek kolay; onu doğru yerde kullanmak mesele.",
      trackIndex: 0,
      modeId: "radar",
    },
    {
      title: "Liman Konvoyu",
      summary: "İskele yolundaki konvoyu süre dolmadan geç.",
      briefing: "Kamyonların arasından güvenli boşlukları bul ve liman çıkışına ulaş.",
      dialogue: "Konvoy yavaş ilerliyor. Bakalım sen yolunu bulabilecek misin?",
      trackIndex: 1,
      modeId: "convoy",
    },
  ],
  cappadocia: [
    {
      title: "Kaya Geçidi",
      summary: "Toprak virajlarında drift puanı topla.",
      briefing: "Kapadokya'nın açık vadisinde çizgini kaybetmeden drift yap.",
      dialogue: "Toz kalkınca gerçek sürücüyü göreceğiz.",
      trackIndex: 0,
      modeId: "drift",
    },
    {
      title: "Balonların Gölgesi",
      summary: "Tek turda kişisel hızını kanıtla.",
      briefing: "Gün doğmadan önce rotayı tek başına tamamla.",
      dialogue: "Vadinin öbür ucunda seni bekliyorum.",
      trackIndex: 1,
      modeId: "time-trial",
    },
    {
      title: "Kızıl Vadi Elemesi",
      summary: "Her eleme aralığını atlat ve son sürücü olarak kal.",
      briefing: "Dar kaya geçitlerinde hızını koru; her yirmi saniyede son sıradaki yarış dışı kalır.",
      dialogue: "Toz kalkınca kim sabırlı, kim aceleci ortaya çıkar.",
      trackIndex: 0,
      modeId: "elimination",
    },
    {
      title: "Peri Geçidi Takibi",
      summary: "Öndeki hedef araca yetiş ve yakınında kal.",
      briefing: "Balonların gölgesinde hedefi görüş alanında tut; mesafeyi kapat.",
      dialogue: "Farlarım kayaların arasında. Beni bulabilir misin?",
      trackIndex: 1,
      modeId: "chase",
    },
    {
      title: "Kaya Tozu Turu",
      summary: "Aracına ağır hasar vermeden finişe ulaş.",
      briefing: "Gevşek zeminde fren mesafeni artır; hasarı sınırın altında tut.",
      dialogue: "Kaya yolu sabır ister. Her virajda gazı ölç.",
      trackIndex: 0,
      modeId: "survival",
    },
    {
      title: "Gün Doğumu Nitrosu",
      summary: "Sınırsız nitroyla tek turu önde bitir.",
      briefing: "Açık vadide nitroyu düzlüklerde kullan, viraja girmeden bırak.",
      dialogue: "Güneş yükselmeden finiş çizgisinde buluşalım.",
      trackIndex: 1,
      modeId: "nitro-madness",
    },
  ],
  aegean: [
    {
      title: "Zeytinlik Sprinti",
      summary: "Ege kıyısında tek turluk yarış.",
      briefing: "Mercan'ın gözüne girmek için sahil etabını önde bitir.",
      dialogue: "Sahil yolu dar; çizgini bana bırakma.",
      trackIndex: 0,
      modeId: "sprint",
    },
    {
      title: "Kıyı Radarı",
      summary: "Üç kontrol noktasında hızını koru.",
      briefing: "Virajlara girmeden hızını topla, radar ortalamasını yükselt.",
      dialogue: "Rüzgâr yön değiştirdi. Bakalım hızın da değişecek mi?",
      trackIndex: 1,
      modeId: "radar",
    },
    {
      title: "Rüzgârı Yakala",
      summary: "Sahil virajlarında drift hedefini tamamla.",
      briefing: "Zeytinliklerden kıyıya inerken kontrollü bir kombo kur.",
      dialogue: "Rüzgâr arkandan esiyor; çizgini yine de sen bul.",
      trackIndex: 0,
      modeId: "drift",
    },
    {
      title: "Taş Evler Turu",
      summary: "Kasaba etabında rakiplerini geride bırak.",
      briefing: "Dar sokak çıkışlarında hızını koru ve turu önde tamamla.",
      dialogue: "Taş evlerin arasında yankılanan motorunu duydum.",
      trackIndex: 1,
      modeId: "classic",
    },
    {
      title: "Zeytinlikte Yakın Geçiş",
      summary: "Yoğun kıyı trafiğinde beş temiz yakın geçiş yap.",
      briefing: "Sahil yolundaki araçlara mesafeni ayarla; güvenli boşlukları kullan.",
      dialogue: "Cesaret güzel, ama kontrolsüzlük değil.",
      trackIndex: 0,
      modeId: "traffic-run",
    },
    {
      title: "Gün Batımı Zamanı",
      summary: "Kıyı kasabası turunu en iyi sürenle yarışarak bitir.",
      briefing: "Gün batmadan önce rotayı tamamla ve hayalet çizgini geç.",
      dialogue: "Son ışıklar kaybolmadan bir tur daha at.",
      trackIndex: 1,
      modeId: "time-trial",
    },
  ],
  pamukkale: [
    {
      title: "Beyaz Teraslar",
      summary: "Hasarı sınırda tutarak etabı bitir.",
      briefing: "Kaygan zeminde araca zarar vermeden finişe ulaş.",
      dialogue: "Fren noktasını kaçırma; traverten affetmez.",
      trackIndex: 0,
      modeId: "survival",
    },
    {
      title: "Antik Kent Drifti",
      summary: "Taş virajlarda drift hedefini tamamla.",
      briefing: "Antik taşların arasında kontrollü bir drift kombosu kur.",
      dialogue: "Çizgin temizdi. Şimdi düelloya hazırsın.",
      trackIndex: 1,
      modeId: "drift",
    },
    {
      title: "Traverten Radarı",
      summary: "Beyaz yolda hız kapılarındaki ortalamayı tuttur.",
      briefing: "Islak taşta frenlemeyi erkene al; radar noktalarına kontrollü gir.",
      dialogue: "Hız kapısına kadar sabit kal; sonra frene yüklen.",
      trackIndex: 0,
      modeId: "radar",
    },
    {
      title: "Buhar Koridoru",
      summary: "Termal buharın içindeki hedef araca yetiş.",
      briefing: "Görüş kısa süre azalıyor. Hedefin çizgisini takip edip yaklaş.",
      dialogue: "Buhar dağılıyor. Farlarımı kaybetme.",
      trackIndex: 1,
      modeId: "chase",
    },
    {
      title: "Beyaz Çizgi Elemesi",
      summary: "Kaygan zeminde elenmeden turları tamamla.",
      briefing: "Her yirmi saniyede sıra değişebilir; çizgini koru ve sonuncu olma.",
      dialogue: "Traverten acele edeni değil, dengeli olanı taşır.",
      trackIndex: 0,
      modeId: "elimination",
    },
    {
      title: "Antik Yol Sprinti",
      summary: "Tek turda finişe ulaş ve rakiplerini geç.",
      briefing: "Antik taşların çevresindeki kısa etabı temiz bir sprintle bitir.",
      dialogue: "Son düzlükte fren noktasını kaçırma.",
      trackIndex: 1,
      modeId: "sprint",
    },
  ],
  "black-sea": [
    {
      title: "Sisli Yayla",
      summary: "Yoğun trafikte temiz yakın geçişler yap.",
      briefing: "Sis bastırmadan trafik içindeki güvenli boşlukları bul.",
      dialogue: "Yaylada farların yetmez; dikkatini topla.",
      trackIndex: 0,
      modeId: "traffic-run",
    },
    {
      title: "Çay Bahçesi Geçidi",
      summary: "Dar yolda sprint yarışını kazan.",
      briefing: "Yayla virajlarını hızlı ve temiz geç.",
      dialogue: "Yol daralıyor. Önde kalabilirsen düello senin.",
      trackIndex: 1,
      modeId: "sprint",
    },
    {
      title: "Sis İçinde Hayatta Kal",
      summary: "Sisli yaylada hasarı sınırda tut.",
      briefing: "Görüş azaldığında hızını düşür; yüzde 35 hasara ulaşmadan finişe var.",
      dialogue: "Sis çizgiyi saklar ama yolun ritmi hâlâ duyulur.",
      trackIndex: 0,
      modeId: "survival",
    },
    {
      title: "Şelale Sprinti",
      summary: "Dere geçidinden tek turda önde çık.",
      briefing: "Yağmur ve dar virajlar arasında ritmi kaybetmeden finişe ulaş.",
      dialogue: "Şelalenin sesini geç; ama virajda ayağını gazdan çek.",
      trackIndex: 1,
      modeId: "sprint",
    },
    {
      title: "Kervan Geçidi",
      summary: "Yayla yolundaki kamyon konvoyunu geç.",
      briefing: "Kamyonların arasındaki boşlukları hesapla ve süre dolmadan çıkışa ulaş.",
      dialogue: "Yol dar, konvoy uzun. Sakin kalırsan geçit senin.",
      trackIndex: 0,
      modeId: "convoy",
    },
    {
      title: "Yayla Elemesi",
      summary: "Sis bastırırken son sürücüler arasında kal.",
      briefing: "Her eleme aralığında sıranı koru; yayla virajları hata affetmez.",
      dialogue: "Sis dağılmadan kimin usta olduğu belli olur.",
      trackIndex: 1,
      modeId: "elimination",
    },
  ],
  "eastern-anatolia": [
    {
      title: "Buz ve Zirve",
      summary: "Elenme turunda son sürücü olarak kal.",
      briefing: "Soğuk havada hızını koru ve elenme sayacını atlat.",
      dialogue: "Zirveye çıkan yol herkesi aynı yerde sınar.",
      trackIndex: 0,
      modeId: "elimination",
    },
    {
      title: "Göl Kıyısı Turu",
      summary: "Hasarı düşük tutup tek turu bitir.",
      briefing: "Buzlu kıyı virajlarında aracı sağlam tut.",
      dialogue: "Hava açıyor. Zirvede görüşürüz.",
      trackIndex: 1,
      modeId: "survival",
    },
    {
      title: "Göl Üstü Takip",
      summary: "Buzlu kıyıda öndeki hedefi yakala.",
      briefing: "Göl kıyısındaki buzlu geçitte hedef araçla arandaki mesafeyi kapat.",
      dialogue: "Zirveye çıkan izleri görüyorsan doğru yoldasın.",
      trackIndex: 0,
      modeId: "chase",
    },
    {
      title: "Zirve Driftleri",
      summary: "Karlı geçitlerde drift puanı topla.",
      briefing: "Buz üzerinde kısa ve kontrollü kay; kombo bozulmadan puan hedefini tamamla.",
      dialogue: "Fazla açı hızını alır. Dengeyi bul.",
      trackIndex: 1,
      modeId: "drift",
    },
    {
      title: "Donmuş Düzlük",
      summary: "Rakiplerini geçerek yüksek rakım turunu bitir.",
      briefing: "Karlı düzlüğe çıkarken nitroyu sakla, son virajda kullan.",
      dialogue: "Dağda motor sesi uzağa gider. Finişte görüşürüz.",
      trackIndex: 0,
      modeId: "classic",
    },
    {
      title: "Buz Radarı",
      summary: "Üç hız kapısında güvenli ortalama yakala.",
      briefing: "Buzlu virajdan çıkmadan gaza yüklenme; radar kapılarında hızını topla.",
      dialogue: "Hızını ölçüyoruz; cesaretini değil, kontrolünü göster.",
      trackIndex: 1,
      modeId: "radar",
    },
  ],
  southeast: [
    {
      title: "Kervan Yolu",
      summary: "Kamyon konvoyunu süre dolmadan geç.",
      briefing: "Taş şehirden çıkıp kervan kamyonlarına yetiş.",
      dialogue: "Kervan ağır ilerler ama yolu iyi bilir.",
      trackIndex: 0,
      modeId: "convoy",
    },
    {
      title: "Çarşı Geçitleri",
      summary: "Kalabalık trafikte beş yakın geçiş yap.",
      briefing: "Dar geçitlerde kontrollü sür; yakın geçiş sayacını tamamla.",
      dialogue: "Sabırlı sürdün. Şimdi benimle yarış.",
      trackIndex: 1,
      modeId: "traffic-run",
    },
    {
      title: "Taş Sokak Sprinti",
      summary: "Çarşıdan açık yola tek turda çık.",
      briefing: "Dar sokakların ardından açılan düzlükte rakiplerinin önüne geç.",
      dialogue: "Çarşının ritmi hızlıdır; ama her köşe başka bir sürpriz.",
      trackIndex: 1,
      modeId: "sprint",
    },
    {
      title: "Çarşıda Hayatta Kal",
      summary: "Hasar sınırına ulaşmadan etabı tamamla.",
      briefing: "Dar geçitlerde bariyerlere yaklaşma; aracını sağlam tut.",
      dialogue: "Taş duvarlar yakın. Frenini zamanında kullan.",
      trackIndex: 0,
      modeId: "survival",
    },
    {
      title: "Kervan Arasında Drift",
      summary: "Konvoyun çevresinde kontrollü drift yap.",
      briefing: "Kervan yolunun geniş virajlarında kombo kur ve hedef puana ulaş.",
      dialogue: "Toz kalksın, ama kervanın yolunu kesme.",
      trackIndex: 1,
      modeId: "drift",
    },
    {
      title: "Höyük Elemesi",
      summary: "Açık çöl yolunda son sürücü olarak kal.",
      briefing: "Her yirmi saniyede son sıradaki yarış dışı kalır; hızını dengeli kullan.",
      dialogue: "Sıcak rüzgâr herkesi yavaşlatır. Kimin hazırlıklı olduğunu görelim.",
      trackIndex: 0,
      modeId: "elimination",
    },
  ],
  ankara: [
    {
      title: "Çevre Yolu Takibi",
      summary: "Hedef aracı yakala ve mesafeyi koru.",
      briefing: "Anka başkent çevre yolunda önde. Mesafeyi kapat.",
      dialogue: "Farlarımı görüyorsan hâlâ geridesin.",
      trackIndex: 0,
      modeId: "chase",
    },
    {
      title: "Kavşaklar Sprinti",
      summary: "Tek turu sınırsız nitroyla önde tamamla.",
      briefing: "Son düellodan önce Ankara bulvarlarında hızını göster.",
      dialogue: "Başkentte son çizgiye kadar gaz kesilmez.",
      trackIndex: 1,
      modeId: "nitro-madness",
    },
    {
      title: "Kavşak Klasik",
      summary: "Köprülü kavşaklarda rakiplerini geride bırak.",
      briefing: "Geniş bulvarlarda hızını koru ve turu ilk sırada tamamla.",
      dialogue: "Başkent çizgisi geniş görünür; doğru virajı yine sen seç.",
      trackIndex: 0,
      modeId: "classic",
    },
    {
      title: "Radar Çizgisi",
      summary: "Üç çevre yolu radarında ortalama hızını koru.",
      briefing: "Kavşak girişlerinde hızını ayarla; üç ölçümde de hedefi geç.",
      dialogue: "Göstergeler açık. Şimdi bakalım çizgin de düzgün mü?",
      trackIndex: 1,
      modeId: "radar",
    },
    {
      title: "Gece Yarısı Zamana Karşı",
      summary: "Başkent turunu kendi rekoruna karşı tamamla.",
      briefing: "Şehir ışıkları altında hayalet çizgini takip et ve yeni bir rekor dene.",
      dialogue: "Anka'nın önüne çıkmadan önce saati yen.",
      trackIndex: 0,
      modeId: "time-trial",
    },
    {
      title: "Son Tur Elemesi",
      summary: "Anka'ya meydan okumadan önce sıranı koru.",
      briefing: "Bu son elemede her yirmi saniye önemlidir; finişe kalan son sürücü ol.",
      dialogue: "Son prova bu. Kupaya giden çizgi şimdi açılıyor.",
      trackIndex: 1,
      modeId: "elimination",
    },
  ],
};

function createEvents(): CareerEvent[] {
  const events: CareerEvent[] = [];
  let dependency: string | null = null;

  for (const region of REGION_CATALOG) {
    const boss = CAREER_BOSSES.find((item) => item.regionId === region.id);
    const qualifiers = QUALIFIERS[region.id];
    const routes = REGION_TRACKS.filter((item) => item.region.id === region.id);
    if (!boss || !qualifiers || qualifiers.length !== 6 || routes.length !== 2) {
      throw new Error(`Career campaign data is incomplete for ${region.id}.`);
    }

    qualifiers.forEach((blueprint, index) => {
      const route = routes[blueprint.trackIndex];
      const mode = RACE_MODES.find((item) => item.id === blueprint.modeId);
      if (!route || !mode) {
        throw new Error(`Career event configuration is invalid for ${region.id}.`);
      }
      const id = `${region.id}-event-${index + 1}`;
      events.push({
        id,
        regionId: region.id,
        regionName: region.name,
        stage: index + 1,
        type: "qualifier",
        title: blueprint.title,
        summary: blueprint.summary,
        briefing: blueprint.briefing,
        dialogueSpeaker: boss.name,
        dialogue: blueprint.dialogue,
        trackId: route.track.id,
        trackName: route.track.name,
        modeId: blueprint.modeId,
        modeName: mode.name,
        weather: route.recommendedWeather,
        timeOfDay: route.defaultTime,
        rewardStars: 1,
        dependsOnEventId: dependency,
        bossId: null,
      });
      dependency = id;
    });

    const bossRoute = routes[0]!;
    const bossMode = RACE_MODES.find((item) => item.id === "duel");
    if (!bossMode) throw new Error("Career boss duel mode is missing.");
    const bossEventId = `${region.id}-boss`;
    events.push({
      id: bossEventId,
      regionId: region.id,
      regionName: region.name,
      stage: 7,
      type: "boss",
      title: `${boss.name} · Bölge Düellosu`,
      summary: boss.title,
      briefing: boss.introduction,
      dialogueSpeaker: boss.name,
      dialogue: boss.introduction,
      trackId: bossRoute.track.id,
      trackName: bossRoute.track.name,
      modeId: "duel",
      modeName: bossMode.name,
      weather: bossRoute.recommendedWeather,
      timeOfDay: bossRoute.defaultTime,
      rewardStars: 3,
      dependsOnEventId: dependency,
      bossId: boss.id,
    });
    dependency = bossEventId;
  }
  return events;
}

function validateCampaign(events: CareerEvent[]): readonly CareerEvent[] {
  if (events.length < 55) {
    throw new Error(`Career campaign needs at least 55 events; found ${events.length}.`);
  }
  if (new Set(events.map((event) => event.id)).size !== events.length) {
    throw new Error("Career campaign contains duplicate event IDs.");
  }
  for (const region of REGION_CATALOG) {
    const regionEvents = events.filter((event) => event.regionId === region.id);
    if (
      regionEvents.length !== 7 ||
      regionEvents.filter((event) => event.type === "boss").length !== 1 ||
      regionEvents.some((event, index) => event.stage !== index + 1)
    ) {
      throw new Error(`Career campaign must have six stages and one boss for ${region.id}.`);
    }
  }
  return events;
}

export const CAREER_EVENTS: readonly CareerEvent[] = validateCampaign(createEvents());
export const CAREER_EVENT_COUNT = CAREER_EVENTS.length;

export const CAREER_PROLOGUE = {
  title: "Bir garaj, bir söz, bir yol",
  beats: [
    {
      speaker: "ANLATICI",
      text: "Anadolu'nun küçük bir kasabasında babanın tamirhanesi sessiz kaldı. Onu ayakta tutmak için elinde kalan tek şey, yarım bırakılmış bir proje: Tulpar Prototip.",
    },
    {
      speaker: "SEN",
      text: "Bu arabayı çalıştıracağım. Babamın garajı kapanmayacak; verdiğim sözü yolda tamamlayacağım.",
    },
    {
      speaker: "NİHAN USTA",
      text: "Motor hazır, sürücü. Tulpar Kupası sekiz bölgeden geçiyor. Önce İstanbul'da adını duyur; gerisini yol gösterir.",
    },
  ],
} as const;

export const CAREER_FINALE_TEXT =
  "Anka kaskını çıkarıp elini uzattı. Kasabadaki tamirhanenin tabelası yeniden ışık verdi. Kupayı tek başına değil, yol boyunca tanıştığın herkesle kazandın.";

export function getCareerEventResultDialogue(
  event: CareerEvent,
  won: boolean,
  boss: CareerBoss | null,
): string {
  if (event.type === "boss") {
    if (!boss) throw new Error(`Career boss ${event.bossId ?? "unknown"} is missing.`);
    return won ? boss.victoryLine : boss.defeatLine;
  }
  if (!won) {
    return `Bu kez yol çizgini bozdu. ${event.title} yeniden açık; denemeni bekliyor.`;
  }
  const stageLines: Record<number, string> = {
    1: "İlk etabı geride bıraktın. Kasabadaki garaj için bu, sağlam bir başlangıç.",
    2: "İlk iki sınav tamam. Bölge patronu artık seni ciddiye alıyor.",
    3: "Yeni bir çizgi buldun. Yolun ritmi sana açılmaya başladı.",
    4: "Temiz sürüşün konuşuluyor. Şimdi daha zorlu bir etap seni bekliyor.",
    5: "Bir sınav daha geride kaldı. Patronun düello için hazırlık yapıyor.",
    6: `Son elemeden de çıktın. ${boss?.name ?? "Bölge patronu"} seni düelloya çağırıyor.`,
  };
  return stageLines[event.stage] ?? "Etap tamamlandı. Yolun bir sonraki bölüme açıldı.";
}

export function getCareerBoss(bossId: string | undefined): CareerBoss | null {
  return CAREER_BOSSES.find((boss) => boss.id === bossId) ?? null;
}

export function getCareerEvent(eventId: string | undefined): CareerEvent | null {
  return CAREER_EVENTS.find((event) => event.id === eventId) ?? null;
}

export function getCareerEventsForRegion(regionId: string): CareerEvent[] {
  return CAREER_EVENTS.filter((event) => event.regionId === regionId);
}

export function isCareerEventUnlocked(
  event: CareerEvent,
  completedEventIds: readonly string[],
): boolean {
  return event.dependsOnEventId === null || completedEventIds.includes(event.dependsOnEventId);
}

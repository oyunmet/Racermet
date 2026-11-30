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
  introduction: string,
  victoryLine: string,
  defeatLine: string,
  speedAdjustment: number,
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
  };
  return {
    id: `boss-${regionId}`,
    regionId,
    name,
    title,
    vehicleName,
    color,
    introduction,
    victoryLine,
    defeatLine,
    racer,
  };
}

export const CAREER_BOSSES: readonly CareerBoss[] = [
  createBoss(
    "istanbul",
    "Poyraz Kaptan",
    "Boğazın gece pilotu",
    "Karayel RS",
    "poyraz-kaptan",
    "#3B9CA3",
    "Boğaz'ın dar çizgisinde hız değil, soğukkanlılık kazanır. Gece yarışı başlıyor.",
    "Dümeni sana bırakıyorum. Anadolu yolunda adını duymaya devam edeceğim.",
    "Bu gece benimdi. Bir dahaki sefere çizgini daha iyi seç.",
    0,
  ),
  createBoss(
    "cappadocia",
    "Peribacası Cadısı",
    "Vadinin toprak kraliçesi",
    "Peri S",
    "peribacasi",
    "#A483C6",
    "Toz bulutuna girince virajı göremezsin. Vadinin ritmini bulabilir misin?",
    "Kapadokya'nın yolları seni kabul etti. Sıradaki bölgeye geçebilirsin.",
    "Kayaların arasındaki çizgiyi kaçırdın. Vadide bir tur daha at.",
    0.8,
  ),
  createBoss(
    "aegean",
    "Mercan",
    "Ege kıyılarının çizgi ustası",
    "Mercan GT",
    "mercan",
    "#E17A63",
    "Sahil virajları aceleyi affetmez. Önce ritmi yakala, sonra beni geç.",
    "Temiz sürdün. Ege'nin rüzgârı artık arkanda.",
    "Kıyı çizgisini ben kapattım. Yeniden denemek istersen buradayım.",
    0.3,
  ),
  createBoss(
    "pamukkale",
    "Traverten Gölgesi",
    "Beyaz yollarda fren ustası",
    "Ak Köpük",
    "beyaz-simsek",
    "#DDE5E2",
    "Islak taşta her fren bir karar. Dengeyi korursan finişte görüşürüz.",
    "Pamukkale'de çizgiyi sen buldun. Yolun açık olsun.",
    "Taş zemin seni benden önce yavaşlattı. Tekrar gel.",
    -0.2,
  ),
  createBoss(
    "black-sea",
    "Sis Ustası",
    "Yaylaların puslu gölgesi",
    "Sis 4x4",
    "dag-kartali",
    "#98B4A2",
    "Sis içinde farlara bakma, yolun kıvrımını hisset. Yayla seni sınayacak.",
    "Sis dağıldı, yol açıldı. Karadeniz etabını geçtin.",
    "Bu virajları sis benden iyi tanıyor. Bir tur daha ister misin?",
    -0.4,
  ),
  createBoss(
    "eastern-anatolia",
    "Dağ Kartalı",
    "Yüksek geçitlerin hakimi",
    "Zirve 4x4",
    "dag-kartali",
    "#8097C3",
    "Buzda gazı değil, ağırlığı yönet. Zirveye çıkan yol şimdi başlıyor.",
    "Zirve çizgisini kazandın. Doğu geçidi senin için açıldı.",
    "Buz seni çizgiden çıkardı. Dağa saygıyla tekrar gel.",
    1.1,
  ),
  createBoss(
    "southeast",
    "Kervan Ustası",
    "Taş yolların sabırlı sürücüsü",
    "Kervan XR",
    "kervan-ustasi",
    "#C8A15B",
    "Dar sokakta en hızlı olan değil, en doğru yerde fren yapan kazanır.",
    "Güneydoğu yolunu temiz aldın. Kervan artık seninle ilerliyor.",
    "Çarşı geçitlerinde acele ettin. Yeniden denemeye hazırsın.",
    0.4,
  ),
  createBoss(
    "ankara",
    "Gece Kuşu",
    "Başkent çevre yolunun efsanesi",
    "Kuzgun R",
    "gece-kusu",
    "#7B8B98",
    "Son etapta rakibin değil, kendi sınırın karşında. Başkentte buluşalım.",
    "Başkent finişini aldın. TULPAR Kupası'nın kapısı artık açık.",
    "Bu gece başkentin ışıkları beni seçti. Kupaya giden yolu tekrar dene.",
    0.1,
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

const QUALIFIERS: Record<string, [QualifierBlueprint, QualifierBlueprint]> = {
  istanbul: [
    {
      title: "Boğazda İlk Viraj",
      summary: "Kıyı çizgisinde ilk sürüş sınavı.",
      briefing: "Poyraz Kaptan seni gece etabına çağırmadan önce Boğaz yolunda kendini göster.",
      dialogue: "Yeni bir isim duydum. Boğaz'da konuşuruz.",
      trackIndex: 0,
      modeId: "classic",
    },
    {
      title: "Surların Üstünde",
      summary: "Surlar ve Vapur Yolu'nda tek tur sprint.",
      briefing: "Kısa etapta temiz bir tur at; Poyraz'ın düellosuna hak kazan.",
      dialogue: "Finiş çizgisinde olacağım. Geç kalma.",
      trackIndex: 1,
      modeId: "sprint",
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
  ],
  ankara: [
    {
      title: "Çevre Yolu Takibi",
      summary: "Hedef aracı yakala ve mesafeyi koru.",
      briefing: "Gece Kuşu başkent çevre yolunda önde. Mesafeyi kapat.",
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
  ],
};

function createEvents(): CareerEvent[] {
  const events: CareerEvent[] = [];
  let dependency: string | null = null;

  for (const region of REGION_CATALOG) {
    const boss = CAREER_BOSSES.find((item) => item.regionId === region.id);
    const qualifiers = QUALIFIERS[region.id];
    const routes = REGION_TRACKS.filter((item) => item.region.id === region.id);
    if (!boss || !qualifiers || routes.length !== 2) {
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
      stage: 3,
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

export const CAREER_EVENTS: readonly CareerEvent[] = createEvents();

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

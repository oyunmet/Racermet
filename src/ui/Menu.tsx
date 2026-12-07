import { useState } from 'react';
import { ACCESSORIES, CHAPTERS, useGameStore } from '../game/store';
import type { QualityPreset } from '../game/store';
import { raceAudio } from '../game/RaceAudio';
import type { VehicleModel } from '../models/catalog';
import './Menu.css';

type MenuTab = 'story' | 'garage' | 'accessories' | 'leaderboard' | 'settings';

interface MenuProps {
  catalog: VehicleModel[];
  selected: VehicleModel | null;
  onSelect: (vehicle: VehicleModel) => void;
}

const RACERS = [
  { name: 'Mira Volt', score: 2480, tag: 'YAPAY ZEKÂ' },
  { name: 'Rex Turbo', score: 2210, tag: 'YAPAY ZEKÂ' },
  { name: 'Nova Drift', score: 1940, tag: 'YAPAY ZEKÂ' },
  { name: 'Kai Apex', score: 1680, tag: 'YAPAY ZEKÂ' },
  { name: 'Luna Shift', score: 1490, tag: 'YAPAY ZEKÂ' },
  { name: 'Riko Rush', score: 1270, tag: 'YAPAY ZEKÂ' },
  { name: 'Tess Vector', score: 1090, tag: 'YAPAY ZEKÂ' },
];

export function Menu({ catalog, selected, onSelect }: MenuProps) {
  const [tab, setTab] = useState<MenuTab>('story');
  const screen = useGameStore((state) => state.screen);
  const coins = useGameStore((state) => state.coins);
  const dailyRewardDate = useGameStore((state) => state.dailyRewardDate);
  const score = useGameStore((state) => state.score);
  const bestScore = useGameStore((state) => state.bestScore);
  const raceMode = useGameStore((state) => state.raceMode);
  const quality = useGameStore((state) => state.quality);
  const soundEnabled = useGameStore((state) => state.soundEnabled);
  const controlSensitivity = useGameStore((state) => state.controlSensitivity);
  const chapterId = useGameStore((state) => state.selectedChapter);
  const ownedVehicles = useGameStore((state) => state.ownedVehicleIds);
  const ownedAccessories = useGameStore((state) => state.ownedAccessories);
  const equipped = useGameStore((state) => state.equippedAccessories);
  const setScreen = useGameStore((state) => state.setScreen);
  const selectChapter = useGameStore((state) => state.selectChapter);
  const startRace = useGameStore((state) => state.startRace);
  const claimDailyReward = useGameStore((state) => state.claimDailyReward);
  const purchaseVehicle = useGameStore((state) => state.purchaseVehicle);
  const purchaseAccessory = useGameStore((state) => state.purchaseAccessory);
  const toggleAccessory = useGameStore((state) => state.toggleAccessory);
  const selectRaceMode = useGameStore((state) => state.selectRaceMode);
  const setQuality = useGameStore((state) => state.setQuality);
  const setSoundEnabled = useGameStore((state) => state.setSoundEnabled);
  const setControlSensitivity = useGameStore((state) => state.setControlSensitivity);
  const chapter = CHAPTERS.find((item) => item.id === chapterId) ?? CHAPTERS[0];
  const dailyClaimed = dailyRewardDate === new Date().toLocaleDateString('sv-SE');
  const standings = [...RACERS, { name: 'SEN', score: bestScore, tag: 'MET PİLOTU' }]
    .sort((left, right) => right.score - left.score);

  const changeTab = (next: MenuTab) => {
    setTab(next);
    setScreen(next === 'garage' || next === 'accessories' ? 'garage' : 'menu');
  };

  const beginRace = () => {
    if (soundEnabled) void raceAudio.start();
    startRace();
  };

  return (
    <main className="met-menu">
      <header className="met-topbar">
        <button className="met-brand" onClick={() => { changeTab('story'); }} aria-label="Ana menü">
          <span className="met-brand-mark">MET</span>
          <span className="met-brand-sub">PRODUCTION / RACING DIVISION</span>
        </button>
        <div className="met-top-actions">
          <span className="met-wallet"><span className="coin-mark">M</span>{coins.toLocaleString('tr-TR')}</span>
          <button className="met-daily" disabled={dailyClaimed} onClick={() => claimDailyReward()}>
            {dailyClaimed ? 'ÖDÜL ALINDI' : 'GÜNLÜK ÖDÜL'} <b>{dailyClaimed ? '✓' : '+250'}</b>
          </button>
        </div>
      </header>

      <nav className="met-nav" aria-label="Oyun menusu">
        <span className="met-nav-label">GARAJ</span>
        <button className={tab === 'story' ? 'active' : ''} onClick={() => changeTab('story')}>Hikâye</button>
        <button className={tab === 'garage' ? 'active' : ''} onClick={() => changeTab('garage')}>Araçlar</button>
        <button className={tab === 'accessories' ? 'active' : ''} onClick={() => changeTab('accessories')}>Aksesuar</button>
        <button className={tab === 'leaderboard' ? 'active' : ''} onClick={() => changeTab('leaderboard')}>Sıralama</button>
        <button className={tab === 'settings' ? 'active' : ''} onClick={() => changeTab('settings')}>Ayarlar</button>
        <div className="met-nav-bottom"><span>SEZON 01</span><strong>ASFALTIN ÇAĞRISI</strong></div>
      </nav>

      <section className="met-content">
        {screen === 'results' ? (
          <div className="met-results">
            <p className="met-kicker">YARIŞ TAMAMLANDI</p>
            <h1>ASFALTA<br />İZİNİ BIRAKTIN.</h1>
            <p className="met-result-score">{score.toLocaleString('tr-TR')} <span>PUAN</span></p>
            <button className="met-primary" onClick={() => setScreen('menu')}>GARAJA DON <span>↗</span></button>
          </div>
        ) : tab === 'story' ? (
          <>
            <div className="met-heading-row">
              <div><p className="met-kicker">MET RACING / HİKÂYE MODU</p><h1>Asfaltın<br /><em>çağrısı.</em></h1></div>
              <p className="met-chapter-count">BÖLÜM {String(CHAPTERS.findIndex((item) => item.id === chapterId) + 1).padStart(2, '0')} <span>/ 04</span></p>
            </div>
            <p className="met-story-copy">Şehir geceleri artık başka bir ritimde. MET ekibinin yeni pilotu olarak limandan başla, rakiplerini geride bırak ve finalde kendi efsaneni yaz.</p>
            <div className="met-chapters">
              {CHAPTERS.map((item, index) => (
                <button key={item.id} className={`met-chapter ${chapterId === item.id ? 'selected' : ''}`} onClick={() => selectChapter(item.id)}>
                  <span className="chapter-index">0{index + 1}</span>
                  <span className="chapter-copy"><b>{item.title}</b><small>{item.location}</small></span>
                  <span className="chapter-reward">{item.reward} <small>M</small></span>
                </button>
              ))}
            </div>
            <div className="met-bottom-row">
              <div className="met-car-caption"><span>AKTIF ARAC</span><b>{selected?.label ?? 'Arac secilmedi'}</b></div>
              <div className="met-start-actions">
                <div className="met-mode-toggle" aria-label="Yarış modu">
                  <button className={raceMode === 'race' ? 'active' : ''} onClick={() => selectRaceMode('race')}>TEK YARIŞ</button>
                  <button className={raceMode === 'timeTrial' ? 'active' : ''} onClick={() => selectRaceMode('timeTrial')}>ZAMANA KARŞI</button>
                </div>
                <button className="met-primary" onClick={beginRace}>YARIŞA BAŞLA <span>↗</span></button>
              </div>
            </div>
          </>
        ) : tab === 'garage' ? (
          <>
            <p className="met-kicker">MET MOTORSPORT / FİLO</p><h1>Aracını<br /><em>seç.</em></h1>
            <p className="met-story-copy">Her makine pistte farklı bir karakter taşır. Satın aldığın aracı seçerek garajına ekle.</p>
            <div className="met-inventory">
              {catalog.slice(0, 12).map((vehicle, index) => {
                const owned = ownedVehicles.includes(vehicle.id) || selected?.id === vehicle.id;
                const price = 350 + index * 250;
                return <article className={`met-vehicle ${selected?.id === vehicle.id ? 'chosen' : ''}`} key={vehicle.id}>
                  <span className="vehicle-number">{String(index + 1).padStart(2, '0')}</span>
                  <div><b>{vehicle.label}</b><small>{vehicle.size[0].toFixed(1)}M SINIF / {vehicle.kb} KB</small></div>
                  {owned ? <button onClick={() => onSelect(vehicle)}>{selected?.id === vehicle.id ? 'SEÇİLİ' : 'SEÇ'}</button> : <button disabled={coins < price} onClick={() => { if (purchaseVehicle(vehicle.id, price)) onSelect(vehicle); }}>{price} M</button>}
                </article>;
              })}
            </div>
          </>
        ) : tab === 'accessories' ? (
          <>
            <p className="met-kicker">MET MOTORSPORT / ÖZELLEŞTİRME</p><h1>Detaylar<br /><em>fark yaratır.</em></h1>
            <p className="met-story-copy">Aracına pist karakterini yansıtan parçaları ekle. Sahip olduğun parçaları açıp kapatabilirsin.</p>
            <div className="met-accessories">
              {ACCESSORIES.map((item) => {
                const owned = ownedAccessories.includes(item.id);
                const active = equipped.includes(item.id);
                return <article className="met-accessory" key={item.id}>
                  <span className="accessory-swatch" style={{ background: item.color }} />
                  <div><b>{item.name}</b><small>{active ? 'ARACINDA TAKILI' : 'MET ATÖLYESİ'}</small></div>
                  {owned ? <button onClick={() => toggleAccessory(item.id)}>{active ? 'ÇIKAR' : 'TAK'}</button> : <button disabled={coins < item.price} onClick={() => { if (purchaseAccessory(item.id, item.price)) toggleAccessory(item.id); }}>{item.price} M</button>}
                </article>;
              })}
            </div>
          </>
        ) : tab === 'leaderboard' ? (
          <>
            <p className="met-kicker">MET RACING / SEZON TABLOSU</p><h1>En hızlılar<br /><em>burada.</em></h1>
            <div className="met-leaderboard">{standings.map((racer, index) => <div className="met-racer" key={racer.name}><strong>0{index + 1}</strong><span><b>{racer.name}</b><small>{racer.tag}</small></span><i>{racer.score.toLocaleString('tr-TR')}</i></div>)}</div>
            <p className="met-online-note">Yapay zekâ rakipleriyle yerel sezon tablosu. Çevrim içi eşleştirme sunucu desteğiyle etkinleştirilebilir.</p>
          </>
        ) : (
          <>
            <p className="met-kicker">MET RACING / SİSTEM</p><h1>Yarışını<br /><em>ayarla.</em></h1>
            <div className="met-settings">
              <div className="met-setting-row"><span><b>Görüntü kalitesi</b><small>Düşük donanımda performansı artırır</small></span><div className="met-segmented">{(['low', 'medium', 'high'] as QualityPreset[]).map((preset) => <button key={preset} className={quality === preset ? 'active' : ''} onClick={() => setQuality(preset)}>{preset === 'low' ? 'DÜŞÜK' : preset === 'medium' ? 'ORTA' : 'YÜKSEK'}</button>)}</div></div>
              <div className="met-setting-row"><span><b>Ses efektleri</b><small>Motor, lastik ve nitro sesleri</small></span><button className={`met-switch ${soundEnabled ? 'on' : ''}`} role="switch" aria-checked={soundEnabled} onClick={() => setSoundEnabled(!soundEnabled)}>{soundEnabled ? 'AÇIK' : 'KAPALI'}</button></div>
              <label className="met-setting-row sensitivity-row"><span><b>Direksiyon hassasiyeti</b><small>{controlSensitivity.toFixed(1)}×</small></span><input type="range" min="0.5" max="1.5" step="0.1" value={controlSensitivity} onChange={(event) => setControlSensitivity(Number(event.target.value))} /></label>
            </div>
          </>
        )}
      </section>

      <aside className="met-side-note">
        <span className="side-line" />
        <span>{chapter.location}</span>
        <b>{chapter.title}</b>
        <small>GECE YARISI / 23:40</small>
        <span className="side-coordinates">40° 58' N<br />29° 04' E</span>
      </aside>
      <footer className="met-footer"><span>MET PRODUCTION © 2026</span><span>{screen === 'results' ? 'SEZON SONU' : 'WASD / OK TUŞLARI SÜRÜŞ'}</span><button onClick={() => setScreen('menu')}>ANA MENÜ</button></footer>
    </main>
  );
}
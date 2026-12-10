import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import IntroSplash from "@/components/game/IntroSplash";
import MainMenu from "@/components/game/MainMenu";
import RaceScreen from "@/components/game/RaceScreen";
import GarageScreen from "@/components/game/GarageScreen";
import ShopScreen from "@/components/game/ShopScreen";
import StoryScreen from "@/components/game/StoryScreen";
import AccountScreen from "@/components/game/AccountScreen";
import { MAX_UPGRADE, UPGRADES, getCar, repairCost, xpForLevel } from "@/game/catalog";
import { loadCloud, loadLocal, mergeCloud, saveCloud, saveLocal, submitScore } from "@/lib/progress";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/")({
  component: ApexApp,
  head: () => ({
    meta: [
      { title: "APEX — MET Production" },
      { name: "description", content: "APEX: gerçeğe yakın araçlar, nitro ve sonsuz otoban. MET Production yapımı." },
    ],
  }),
});

const QUICK_THEMES = ["city", "night", "riverside", "desert"];

function ApexApp() {
  const { user, isAuthenticated } = useAuth();
  const [phase, setPhase] = useState("intro");
  const [view, setView] = useState("menu");
  const [profile, setProfile] = useState(loadLocal());
  const [race, setRace] = useState(null);
  const [raceKey, setRaceKey] = useState(0);
  const [muted, setMuted] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const loadedRef = useRef(false);
  const saveTimer = useRef(null);

  useEffect(() => {
    setProfile(loadLocal());
    loadedRef.current = true;
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!loadedRef.current) return;
    saveLocal(profile);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (profile.id) saveCloud(profile.id, profile);
    }, 1400);
  }, [profile]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    (async () => {
      const rec = await loadCloud();
      if (cancelled) return;
      const local = loadLocal();
      if (rec) {
        const merged = mergeCloud(local, rec);
        merged.gold = Math.max(merged.gold, local.gold);
        merged.best_distance = Math.max(merged.best_distance, local.best_distance);
        setProfile(merged);
      } else {
        const created = await saveCloud(null, local);
        if (created?.id && !cancelled) setProfile((p) => ({ ...p, id: created.id }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const activeCar = getCar(profile.active_car);

  const startRace = (chapter, mode) => {
    setRace({ chapter, mode });
    setRaceKey((k) => k + 1);
    setPhase("race");
  };

  const startQuickRace = () => {
    const theme = QUICK_THEMES[Math.floor(Math.random() * QUICK_THEMES.length)];
    startRace(
      {
        id: 0,
        name: "Hızlı Yarış",
        theme,
        target: 3000,
        traffic: 1,
        ramps: 1,
        reward: 1200,
        desc: "Sonsuz otobanda serbest sürüş.",
      },
      "quick",
    );
  };

  const handleFinish = (payload) => {
    const chapterId = race?.chapter?.id || 0;
    setProfile((p) => {
      let xp = p.xp + Math.round(payload.score / 8);
      let level = p.level;
      while (xp >= xpForLevel(level)) {
        xp -= xpForLevel(level);
        level += 1;
      }
      return {
        ...p,
        gold: p.gold + payload.gold,
        xp,
        level,
        total_races: p.total_races + 1,
        total_score: p.total_score + payload.score,
        best_distance: Math.max(p.best_distance, payload.distance),
        damage: { ...p.damage, [p.active_car]: payload.damage },
        chapter_index: payload.completed ? Math.max(p.chapter_index, chapterId) : p.chapter_index,
      };
    });
    if (isAuthenticated) {
      submitScore({
        playerName: user?.full_name || user?.email?.split("@")[0] || "Sürücü",
        carName: `${activeCar.brand} ${activeCar.name}`,
        chapter: race?.chapter?.name,
        score: payload.score,
        distance: payload.distance,
        topSpeed: payload.topSpeed,
      });
    }
  };

  const repairCar = (carId) =>
    setProfile((p) => {
      const dmg = Math.round(p.damage?.[carId] || 0);
      const cost = repairCost(dmg);
      if (dmg <= 0 || p.gold < cost) return p;
      return { ...p, gold: p.gold - cost, damage: { ...p.damage, [carId]: 0 } };
    });

  const buyCar = (carId) =>
    setProfile((p) => {
      const car = getCar(carId);
      if (p.owned_cars.includes(carId) || p.gold < car.price) return p;
      return {
        ...p,
        gold: p.gold - car.price,
        owned_cars: [...p.owned_cars, carId],
        active_car: carId,
      };
    });

  const buyUpgrade = (carId, upgId) =>
    setProfile((p) => {
      const upg = UPGRADES.find((u) => u.id === upgId);
      const lvl = p.upgrades?.[carId]?.[upgId] || 0;
      if (!upg || lvl >= MAX_UPGRADE) return p;
      const price = upg.prices[lvl];
      if (p.gold < price) return p;
      return {
        ...p,
        gold: p.gold - price,
        upgrades: { ...p.upgrades, [carId]: { ...(p.upgrades?.[carId] || {}), [upgId]: lvl + 1 } },
      };
    });

  const selectCar = (carId) => setProfile((p) => ({ ...p, active_car: carId }));

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center game-shell">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
      </div>
    );
  }

  if (phase === "intro") return <IntroSplash onDone={() => setPhase("menu")} />;

  if (phase === "race" && race) {
    return (
      <RaceScreen
        key={raceKey}
        car={activeCar}
        profile={profile}
        chapter={race.chapter}
        gold={profile.gold}
        muted={muted}
        repairPrice={repairCost(profile.damage?.[profile.active_car] || 0)}
        onFinish={handleFinish}
        onExit={() => {
          setPhase("menu");
          setRace(null);
        }}
        onRepair={() => {
          repairCar(profile.active_car);
          setRaceKey((k) => k + 1);
        }}
        onRetry={() => setRaceKey((k) => k + 1)}
      />
    );
  }

  if (view === "garage") {
    return (
      <GarageScreen
        profile={profile}
        onBack={() => setView("menu")}
        onSelectCar={selectCar}
        onBuyUpgrade={buyUpgrade}
        onRepair={repairCar}
      />
    );
  }

  if (view === "shop") {
    return (
      <ShopScreen profile={profile} onBack={() => setView("menu")} onBuyCar={buyCar} onSelectCar={selectCar} />
    );
  }

  if (view === "story") {
    return <StoryScreen profile={profile} onBack={() => setView("menu")} onStart={(ch) => startRace(ch, "story")} />;
  }

  if (view === "account") {
    return (
      <AccountScreen
        profile={profile}
        onBack={() => setView("menu")}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
      />
    );
  }

  return (
    <MainMenu
      player={{ ...profile, xpMax: xpForLevel(profile.level) }}
      car={{ ...activeCar, stats: activeCar.stats }}
      onAction={(key) => {
        if (key === "race") startQuickRace();
        else if (key === "story") setView("story");
        else if (key === "garage") setView("garage");
        else if (key === "shop") setView("shop");
        else if (key === "settings") setView("account");
      }}
    />
  );
}
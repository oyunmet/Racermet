import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type GameScreen = 'intro' | 'menu' | 'garage' | 'race' | 'results';
export type RaceMode = 'race' | 'timeTrial';
export type QualityPreset = 'low' | 'medium' | 'high';

export const CHAPTERS = [
	{ id: 'harbor', title: 'Liman Baskını', location: 'MET Limanları', reward: 180, unlocked: true },
	{ id: 'downtown', title: 'Gece Hattı', location: 'Neon Şehir', reward: 260, unlocked: true },
	{ id: 'mountain', title: 'Dağ Geçidi', location: 'Kuzey Serpantini', reward: 340, unlocked: true },
	{ id: 'finale', title: 'Son Tur', location: 'MET Grand Prix', reward: 500, unlocked: true },
] as const;

export const ACCESSORIES = [
	{ id: 'spoiler', name: 'Karbon Kanat', price: 220, color: '#f16a35' },
	{ id: 'neon', name: 'Neon Alti Isik', price: 160, color: '#59d6d0' },
	{ id: 'rims', name: 'Yaris Jantlari', price: 140, color: '#f5ca58' },
] as const;

interface GameStore {
	screen: GameScreen;
	coins: number;
	score: number;
	bestScore: number;
	raceMode: RaceMode;
	quality: QualityPreset;
	soundEnabled: boolean;
	controlSensitivity: number;
	selectedChapter: string;
	selectedVehicleId: string;
	ownedVehicleIds: string[];
	ownedAccessories: string[];
	equippedAccessories: string[];
	dailyRewardDate: string;
	setScreen: (screen: GameScreen) => void;
	selectChapter: (id: string) => void;
	selectVehicle: (id: string) => void;
	selectRaceMode: (mode: RaceMode) => void;
	setQuality: (quality: QualityPreset) => void;
	setSoundEnabled: (enabled: boolean) => void;
	setControlSensitivity: (sensitivity: number) => void;
	addCoins: (amount: number) => void;
	addScore: (amount: number) => void;
	startRace: () => void;
	finishRace: (reward: number) => void;
	claimDailyReward: () => boolean;
	purchaseVehicle: (id: string, price: number) => boolean;
	purchaseAccessory: (id: string, price: number) => boolean;
	toggleAccessory: (id: string) => void;
}

const today = () => new Date().toLocaleDateString('sv-SE');

export const useGameStore = create<GameStore>()(persist((set, get) => ({
	screen: 'intro',
	coins: 500,
	score: 0,
	bestScore: 0,
	raceMode: 'race',
	quality: 'medium',
	soundEnabled: true,
	controlSensitivity: 1,
	selectedChapter: CHAPTERS[0].id,
	selectedVehicleId: 'race-future',
	ownedVehicleIds: ['race-future'],
	ownedAccessories: [],
	equippedAccessories: [],
	dailyRewardDate: '',
	setScreen: (screen) => set({ screen }),
	selectChapter: (id) => set({ selectedChapter: id }),
	selectVehicle: (id) => set({ selectedVehicleId: id }),
	selectRaceMode: (raceMode) => set({ raceMode }),
	setQuality: (quality) => set({ quality }),
	setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
	setControlSensitivity: (controlSensitivity) => set({ controlSensitivity: Math.max(0.5, Math.min(1.5, controlSensitivity)) }),
	addCoins: (amount) => set((state) => ({ coins: state.coins + Math.max(0, Math.floor(amount)) })),
	addScore: (amount) => set((state) => ({ score: state.score + Math.max(0, Math.floor(amount)) })),
	startRace: () => set({ screen: 'race', score: 0 }),
	finishRace: (reward) => set((state) => ({
		screen: 'results',
		coins: state.coins + reward,
		bestScore: Math.max(state.bestScore, state.score),
	})),
	claimDailyReward: () => {
		if (get().dailyRewardDate === today()) return false;
		set((state) => ({ coins: state.coins + 250, dailyRewardDate: today() }));
		return true;
	},
	purchaseVehicle: (id, price) => {
		const state = get();
		if (state.ownedVehicleIds.includes(id) || state.coins < price) return false;
		set({ coins: state.coins - price, ownedVehicleIds: [...state.ownedVehicleIds, id] });
		return true;
	},
	purchaseAccessory: (id, price) => {
		const state = get();
		if (state.ownedAccessories.includes(id) || state.coins < price) return false;
		set({ coins: state.coins - price, ownedAccessories: [...state.ownedAccessories, id] });
		return true;
	},
	toggleAccessory: (id) => set((state) => ({
		equippedAccessories: state.equippedAccessories.includes(id)
			? state.equippedAccessories.filter((item) => item !== id)
			: [...state.equippedAccessories, id],
	})),
}), {
	name: 'met-racing-save',
	storage: createJSONStorage(() => localStorage),
	partialize: (state) => ({
		coins: state.coins,
		bestScore: state.bestScore,
		raceMode: state.raceMode,
		quality: state.quality,
		soundEnabled: state.soundEnabled,
		controlSensitivity: state.controlSensitivity,
		selectedChapter: state.selectedChapter,
		selectedVehicleId: state.selectedVehicleId,
		ownedVehicleIds: state.ownedVehicleIds,
		ownedAccessories: state.ownedAccessories,
		equippedAccessories: state.equippedAccessories,
		dailyRewardDate: state.dailyRewardDate,
	}),
}));

/**
 * Global Horology Rheostat configuration & palette.
 */
export const CONFIG = Object.freeze({
  simulation: {
    fixedDt: 1 / 60,
    maxFrameDt: 0.05,
    worldRadius: 270,
  },

  palette: {
    plateBase: '#151c27',
    plateChamber: '#101620',
    brassLight: '#edd06b',
    brass: '#d4af37',
    brassDark: '#8a6b20',
    gold: '#f5c542',
    steelLight: '#cfd9e6',
    steel: '#9aa8ba',
    steelDark: '#4f5d70',
    bluedSteel: '#5899e2',
    ruby: '#d94163',
    emerald: '#34d399',
    amber: '#f59e0b',
    danger: '#ef4444',
  },
});

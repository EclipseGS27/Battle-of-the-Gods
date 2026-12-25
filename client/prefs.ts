// The player's own settings. Read by the sound, the camera and the lens; changed only on the settings page.
export const usual = { master: 1, effects: .6, music: .6, shake: 1, flash: 1, quality: 'auto' as 'auto' | 'high' | 'low', /** In a duel. */ camera: 'side' as 'side' | 'behind' };
export const prefs = { ...usual };
export const save = () => { try { localStorage.setItem('settings', JSON.stringify(prefs)); } catch { /* a private window forgets */ } };
try { const x = JSON.parse(localStorage.getItem('settings') ?? '{}'); for (const k of ['master', 'effects', 'music', 'shake', 'flash'] as const) if (x[k] >= 0 && x[k] <= 1) prefs[k] = +x[k]; if (['auto', 'high', 'low'].includes(x.quality)) prefs.quality = x.quality; if (x.camera === 'behind') prefs.camera = 'behind'; } catch { /* the usual ones */ }

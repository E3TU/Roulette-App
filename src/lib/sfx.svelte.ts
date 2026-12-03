let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let lastTick = 0;

const tickGap = 40;

let muted = $state(false);

function audio(): AudioContext | null {
	if (typeof window === 'undefined') return null;
	if (!ctx) {
		const Ctor = window.AudioContext ?? (window as any).webkitAudioContext;
		if (!Ctor) return null;
		ctx = new Ctor();
		master = ctx.createGain();
		master.gain.value = 0.5;
		master.connect(ctx.destination);
	}
	return ctx;
}

function live(): AudioContext | null {
	const ac = audio();
	if (!ac || muted || !master) return null;
	if (ac.state === 'suspended') void ac.resume();
	return ac;
}

function tone(freq: number, duration: number, type: OscillatorType, gain: number, glide?: number) {
	const ac = live();
	if (!ac || !master) return;
	const now = ac.currentTime;
	const osc = ac.createOscillator();
	const env = ac.createGain();
	osc.type = type;
	osc.frequency.setValueAtTime(freq, now);
	if (glide !== undefined) osc.frequency.exponentialRampToValueAtTime(glide, now + duration);
	env.gain.setValueAtTime(gain, now);
	env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
	osc.connect(env);
	env.connect(master);
	osc.start(now);
	osc.stop(now + duration);
}

function noise(duration: number, gain: number, from = 4000, to = 400) {
	const ac = live();
	if (!ac || !master) return;
	const now = ac.currentTime;
	const frames = Math.floor(ac.sampleRate * duration);
	const buffer = ac.createBuffer(1, frames, ac.sampleRate);
	const data = buffer.getChannelData(0);
	for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
	const src = ac.createBufferSource();
	src.buffer = buffer;
	const filter = ac.createBiquadFilter();
	filter.type = 'bandpass';
	filter.frequency.setValueAtTime(from, now);
	filter.frequency.exponentialRampToValueAtTime(to, now + duration);
	filter.Q.value = 0.8;
	const env = ac.createGain();
	env.gain.setValueAtTime(gain, now);
	env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
	src.connect(filter);
	filter.connect(env);
	env.connect(master);
	src.start(now);
	src.stop(now + duration);
}

export function unlock() {
	audio();
}

export function tick() {
	const now = performance.now();
	if (now - lastTick < tickGap) return;
	lastTick = now;
	tone(1200, 0.03, 'square', 0.06);
}

export function whoosh() {
	noise(0.3, 0.12, 6000, 300);
}

export function win() {
	tone(523.25, 0.14, 'sine', 0.2);
	setTimeout(() => tone(659.25, 0.14, 'sine', 0.2), 90);
	setTimeout(() => tone(783.99, 0.22, 'sine', 0.22), 180);
}

export function lose() {
	tone(140, 0.4, 'sine', 0.22, 70);
}

export function blip() {
	tone(900, 0.04, 'square', 0.05);
}

export function isMuted() {
	return muted;
}
export function setMuted(value: boolean) {
	muted = value;
}

export function toggleMute() {
	muted = !muted;
	if (!muted) blip();
}

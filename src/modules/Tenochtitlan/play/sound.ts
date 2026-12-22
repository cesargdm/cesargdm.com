import type { News } from '@/lib/tenochtitlan/game/sim'

const KEY = 'tenochtitlan-silent'
let context: AudioContext | undefined

export const silent = () => {
	try {
		return localStorage.getItem(KEY) === '1'
	} catch {
		return false
	}
}
export function setSilent(value: boolean) {
	try {
		localStorage.setItem(KEY, value ? '1' : '0')
	} catch {
		// Private windows may refuse storage; it then lasts for the visit.
	}
}

/** One struck or blown note with a soft end. */
function note(
	at: AudioContext,
	start: number,
	{
		from,
		to = from,
		length,
		loud,
		shape = 'sine',
		attack = 0.004,
	}: {
		from: number
		to?: number
		length: number
		loud: number
		shape?: OscillatorType
		attack?: number
	},
) {
	const wave = at.createOscillator()
	const gain = at.createGain()
	const t = at.currentTime + start
	wave.type = shape
	wave.frequency.setValueAtTime(from, t)
	wave.frequency.exponentialRampToValueAtTime(to, t + length)
	gain.gain.setValueAtTime(0.0001, t)
	gain.gain.exponentialRampToValueAtTime(loud, t + attack)
	gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
	wave.connect(gain).connect(at.destination)
	wave.start(t)
	wave.stop(t + length + 0.05)
}

type Player = (at: AudioContext, start?: number) => void
/** Huehuetl: an upright skin drum. */
const drum: Player = (at, start = 0) => {
	note(at, start, { from: 130, to: 58, length: 0.5, loud: 0.4 })
}
/** Teponaztli: a slit log with two tongues a minor third apart. */
const log =
	(high: boolean): Player =>
	(at, start = 0) => {
		const pitch = high ? 392 : 330
		note(at, start, { from: pitch, length: 0.28, loud: 0.2 })
		note(at, start, { from: pitch * 2.7, length: 0.07, loud: 0.06 })
	}
const conch: Player = (at, start = 0) => {
	for (const [part, loud] of [
		[1, 0.16],
		[2, 0.08],
		[3, 0.035],
	] as const)
		note(at, start, {
			from: 218 * part,
			to: 233 * part,
			length: 1.5,
			loud,
			shape: 'triangle',
			attack: 0.18,
		})
}
const flute =
	(pitch: number): Player =>
	(at, start = 0) => {
		note(at, start, { from: pitch, length: 0.4, loud: 0.1, attack: 0.05 })
	}

const CUES = {
	build: [
		[drum, 0],
		[log(true), 0.12],
	],
	refuse: [[log(false), 0]],
	petition: [
		[flute(587), 0],
		[flute(698), 0.25],
		[flute(880), 0.5],
	],
	good: [
		[log(false), 0],
		[log(true), 0.16],
		[log(true), 0.32],
		[drum, 0.48],
	],
	bad: [
		[drum, 0],
		[drum, 0.28],
	],
	war: [
		[conch, 0],
		[drum, 1.1],
		[drum, 1.4],
		[drum, 1.7],
	],
	reign: [
		[conch, 0],
		[conch, 1.6],
		[log(false), 2.9],
		[log(true), 3.05],
		[drum, 3.2],
	],
} satisfies Record<string, [Player, number][]>
export type Cue = keyof typeof CUES

export const NEWS_CUES: Partial<Record<News['id'], Cue>> = {
	petition: 'petition',
	work: 'good',
	tech: 'good',
	extra: 'good',
	won: 'good',
	repelled: 'good',
	flower: 'good',
	dike: 'good',
	rains: 'good',
	festival: 'reign',
	raid: 'war',
	unpaid: 'war',
	fire: 'bad',
	burnt: 'bad',
	sick: 'bad',
	riot: 'bad',
	sacked: 'bad',
	lost: 'bad',
	rebel: 'bad',
	flood: 'bad',
	famine: 'bad',
	fallen: 'bad',
}

/** Plays after the first click; browsers keep a page silent until then. */
export function play(cue: Cue) {
	if (silent() || !navigator.userActivation?.hasBeenActive) return
	context ??= new AudioContext()
	void context.resume()
	for (const [voice, start] of CUES[cue]) voice(context, start)
}

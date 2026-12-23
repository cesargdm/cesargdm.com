import type { Building } from '@city/world'
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio'
import type { AudioPlayer } from 'expo-audio'
import { AppState } from 'react-native'

import type { Area } from './city/area'
import type { Air } from './city/protocol'
import type { News } from './game/sim'
import { readSilent, readUnsung, writeSilent, writeUnsung } from './store'

const CUES = {
	build: require('../assets/sounds/build.m4a'),
	refuse: require('../assets/sounds/refuse.m4a'),
	petition: require('../assets/sounds/petition.m4a'),
	good: require('../assets/sounds/good.m4a'),
	bad: require('../assets/sounds/bad.m4a'),
	war: require('../assets/sounds/war.m4a'),
	reign: require('../assets/sounds/reign.m4a'),
	dawn: require('../assets/sounds/dawn.m4a'),
	dusk: require('../assets/sounds/dusk.m4a'),
	thunder: require('../assets/sounds/thunder.m4a'),
	temple: require('../assets/sounds/temple.m4a'),
	song: require('../assets/sounds/song.m4a'),
	market: require('../assets/sounds/market.m4a'),
	hearth: require('../assets/sounds/hearth.m4a'),
	clay: require('../assets/sounds/clay.m4a'),
	stone: require('../assets/sounds/stone.m4a'),
	wood: require('../assets/sounds/wood.m4a'),
	water: require('../assets/sounds/water.m4a'),
}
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
	feast: 'reign',
	newfire: 'reign',
	granted: 'good',
	ally: 'good',
	wish: 'petition',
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
	frost: 'bad',
	drought: 'bad',
	locusts: 'bad',
	rats: 'bad',
	quake: 'bad',
	eclipse: 'bad',
	missed: 'bad',
	spurned: 'bad',
	insult: 'bad',
	fallen: 'bad',
}

/** Every instrument heard is one the Mexica had: no strings, no chords. */
const MUSIC = {
	title: require('../assets/sounds/music-title.m4a'),
	day: require('../assets/sounds/music-day.m4a'),
	market: require('../assets/sounds/music-market.m4a'),
	night: require('../assets/sounds/music-night.m4a'),
	war: require('../assets/sounds/music-war.m4a'),
}
type Song = keyof typeof MUSIC
type Mood = 'title' | 'city' | 'war'

const AMBIENCE = {
	lake: require('../assets/sounds/air-lake.m4a'),
	night: require('../assets/sounds/air-night.m4a'),
	rain: require('../assets/sounds/air-rain.m4a'),
	town: require('../assets/sounds/air-town.m4a'),
}
const AREAS: Record<Area, number> = {
	temple: require('../assets/sounds/near-temple.m4a'),
	market: require('../assets/sounds/near-market.m4a'),
	stone: require('../assets/sounds/near-stone.m4a'),
	wood: require('../assets/sounds/near-wood.m4a'),
	clay: require('../assets/sounds/near-clay.m4a'),
	loom: require('../assets/sounds/near-loom.m4a'),
	birds: require('../assets/sounds/near-birds.m4a'),
	water: require('../assets/sounds/near-water.m4a'),
	song: require('../assets/sounds/near-song.m4a'),
	ball: require('../assets/sounds/near-ball.m4a'),
	site: require('../assets/sounds/near-site.m4a'),
}
const LOOPS = { ...AMBIENCE, ...AREAS }
type Place = keyof typeof LOOPS
/** The hours each place is heard in, dawn to dusk unless told otherwise. */
const HOURS: Partial<Record<Area, readonly [from: number, to: number]>> = {
	temple: [0, 24],
	water: [0, 24],
	// Boys and girls went to sing at sunset, until the night was well on.
	song: [9, 23],
}

/** What is heard of a building when it is touched. */
const SITE_CUES: Partial<Record<Building['kind'], Cue>> = {
	hut: 'hearth',
	house: 'hearth',
	compound: 'hearth',
	granary: 'hearth',
	temple: 'temple',
	landmark: 'temple',
	cuicacalli: 'song',
	telpochcalli: 'song',
	tianquiztli: 'market',
	pochteca: 'market',
	potter: 'clay',
	stoneyard: 'stone',
	armoury: 'stone',
	statue: 'stone',
	woodyard: 'wood',
	shipyard: 'wood',
	farm: 'water',
	fishery: 'water',
	fountain: 'water',
	saltworks: 'water',
}

let mute = false
let songless = false
const players = new Map<Cue, AudioPlayer>()

void Promise.all([readSilent(), readUnsung()]).then(([silence, noMusic]) => {
	mute = silence
	songless = noMusic
	setInterval(mix, TICK * 1000)
})
// Whatever the player listens to goes on, and the ring switch is obeyed.
setAudioModeAsync({
	playsInSilentMode: false,
	interruptionMode: 'mixWithOthers',
}).catch((error: unknown) => {
	console.error('Tenochtitlan sound failed', error)
})

export const silent = () => mute
export function setSilent(value: boolean) {
	mute = value
	writeSilent(value)
}

export const unsung = () => songless
export function setUnsung(value: boolean) {
	songless = value
	writeUnsung(value)
}

export function play(cue: Cue) {
	if (mute || AppState.currentState !== 'active') return
	let player = players.get(cue)
	if (!player) players.set(cue, (player = createAudioPlayer(CUES[cue])))
	void player.seekTo(0)
	player.play()
}
export function playAt({ kind, landmark }: Building) {
	const cue = landmark === 'market' ? 'market' : SITE_CUES[kind]
	if (cue) play(cue)
}

/** Seconds between two looks at what should be heard. */
const TICK = 0.2
/** Seconds of the city alone between two pieces. */
const REST = 40
/** Milliseconds before the war piece may be heard again. */
const PEACE = 300_000

type Voice = { player: AudioPlayer; volume: number }
const places = new Map<Place, Voice>()
let song: (Voice & { id: Song }) | undefined
let last: Song | undefined
let rest = 0
let mood: Mood = 'title'
/** When the war piece last ended: raids can follow one another for days. */
let fought = -Infinity
let air: Air | undefined

/** Chooses the music; a piece of another mood fades out. */
export function score(next: Mood) {
	if (next === mood) return
	mood = next
	rest = 1
}

const isNight = (hour: number) => hour < 5.5 || hour > 19

/** Conches woke the priests at midnight; dawn and dusk are marked alike. */
export function hear(now: Air) {
	const before = air?.hour
	air = now
	if (before === undefined) return
	const passed = (hour: number) =>
		(now.hour - hour + 24) % 24 < (now.hour - before + 24) % 24 &&
		(now.hour - before + 24) % 24 < 2
	if (passed(6)) play('dawn')
	if (passed(18.5)) play('dusk')
	if (passed(0)) play('temple')
}

function songsOf(): readonly Song[] {
	if (mood === 'title' || (mood === 'war' && Date.now() - fought > PEACE))
		return [mood]
	return air && isNight(air.hour) ? ['night'] : ['day', 'market']
}

/** How loud the place nearby is at this hour, 0 to 1. */
function hum(by: Air['by']) {
	if (!by || !air) return 0
	const [from, to] = HOURS[by.area] ?? [6, 19]
	return air.hour >= from && air.hour < to ? by.near ** 0.7 : 0
}

function loudness(place: Place) {
	if (!air) return 0
	const { hour, rain, height, by } = air
	const near = Math.min(1, Math.max(0.15, 1.2 - height / 400))
	const dry = 1 - 0.7 * rain
	// The city draws back behind the place the ear is at.
	const open = dry * (1 - 0.65 * hum(by))
	switch (place) {
		case 'lake': {
			return isNight(hour) ? 0 : 0.6 * open
		}
		case 'night': {
			return isNight(hour) ? 0.7 * open : 0
		}
		case 'rain': {
			return rain > 0.01 ? 0.9 * rain : 0
		}
		case 'town': {
			return hour > 6 && hour < 20 ? 0.8 * near * open : 0
		}
		default: {
			return by?.area === place ? hum(by) * dry : 0
		}
	}
}

/** Moves a voice towards a volume, in so many seconds from nothing to all. */
function turn(voice: Voice, to: number, seconds: number) {
	const step = TICK / (mute ? 0.4 : seconds)
	const next = voice.volume + Math.min(step, Math.max(-step, to - voice.volume))
	if (next === voice.volume) return
	voice.volume = next
	voice.player.volume = next
}

function mix() {
	if (AppState.currentState !== 'active') return
	for (const place of Object.keys(LOOPS) as Place[]) {
		const to = mute ? 0 : loudness(place)
		let voice = places.get(place)
		if (!voice) {
			if (!to) continue
			voice = { player: createAudioPlayer(LOOPS[place]), volume: 0 }
			voice.player.loop = true
			voice.player.volume = 0
			places.set(place, voice)
		}
		if (to && !voice.volume) voice.player.play()
		const sounded = voice.volume > 0
		turn(voice, to, place in AREAS ? 2 : 4)
		if (sounded && !voice.volume) voice.player.pause()
	}
	if (!mute && air && air.rain > 0.6 && Math.random() < TICK / 25)
		play('thunder')

	const songs = songsOf()
	const wanted = !mute && !songless
	if (song) {
		const stays = wanted && songs.includes(song.id)
		turn(song, stays ? 0.55 : 0, stays ? 1 : 2.5)
		if (song.volume) return
		song.player.remove()
		song = undefined
	}
	rest -= TICK
	if (!wanted || rest > 0) return
	const id = songs.find((item) => item !== last) ?? songs[0]!
	const player = createAudioPlayer(MUSIC[id])
	player.volume = 0
	player.addListener('playbackStatusUpdate', ({ didJustFinish }) => {
		if (!didJustFinish || song?.player !== player) return
		player.remove()
		song = undefined
		if (id === 'war') fought = Date.now()
		rest = REST
	})
	player.play()
	song = { id, player, volume: 0 }
	last = id
}

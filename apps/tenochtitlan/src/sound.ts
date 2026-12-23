import { createAudioPlayer, setAudioModeAsync } from 'expo-audio'
import type { AudioPlayer } from 'expo-audio'

import type { News } from './game/sim'
import { readSilent, writeSilent } from './store'

const CUES = {
	build: require('../assets/sounds/build.m4a'),
	refuse: require('../assets/sounds/refuse.m4a'),
	petition: require('../assets/sounds/petition.m4a'),
	good: require('../assets/sounds/good.m4a'),
	bad: require('../assets/sounds/bad.m4a'),
	war: require('../assets/sounds/war.m4a'),
	reign: require('../assets/sounds/reign.m4a'),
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

let mute = false
const players = new Map<Cue, AudioPlayer>()

void readSilent().then((value) => {
	mute = value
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

export function play(cue: Cue) {
	if (mute) return
	let player = players.get(cue)
	if (!player) players.set(cue, (player = createAudioPlayer(CUES[cue])))
	void player.seekTo(0)
	player.play()
}

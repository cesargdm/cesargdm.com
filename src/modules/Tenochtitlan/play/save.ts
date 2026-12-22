import { VERSION } from '@/lib/tenochtitlan/game/sim'
import type { State } from '@/lib/tenochtitlan/game/sim'

const KEY = 'tenochtitlan-save'

export function readSave(): State | undefined {
	try {
		const state = JSON.parse(localStorage.getItem(KEY) ?? 'null') as State
		return state?.version === VERSION ? state : undefined
	} catch {
		return undefined
	}
}

export function writeSave(state: State) {
	try {
		localStorage.setItem(KEY, JSON.stringify(state))
	} catch (error) {
		console.error('Tenochtitlan save failed', error)
	}
}

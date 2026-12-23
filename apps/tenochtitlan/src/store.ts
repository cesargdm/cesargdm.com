import AsyncStorage from '@react-native-async-storage/async-storage'
import { useSyncExternalStore } from 'react'

import { upgrade } from './game/sim'
import type { State } from './game/sim'
import { emptyWallet, spend } from './shop/packs'
import type { PackId, Wallet } from './shop/packs'

const SAVE = 'save'
const WALLET = 'wallet'
const SILENT = 'silent'
const UNSUNG = 'unsung'

let wallet: Wallet | undefined
const listeners = new Set<() => void>()

const loading = AsyncStorage.getItem(WALLET).then((text) => {
	wallet = text ? (JSON.parse(text) as Wallet) : emptyWallet()
	for (const listener of listeners) listener()
})
// The shop reports it where the wallet is used.
loading.catch(() => {})

export const useWallet = () =>
	useSyncExternalStore(
		(listener) => {
			listeners.add(listener)
			return () => listeners.delete(listener)
		},
		() => wallet,
	)

function setWallet(next: Wallet) {
	wallet = next
	for (const listener of listeners) listener()
}

/** Resolves once the change is on disk, so the store may close the sale. */
export async function changeWallet(change: (wallet: Wallet) => Wallet) {
	await loading
	setWallet(change(wallet!))
	await AsyncStorage.setItem(WALLET, JSON.stringify(wallet))
}

/** Opens a pack into a game and saves both together. */
export function openPack(id: PackId, state: State, receive: () => void) {
	const next = wallet && spend(wallet, id)
	if (!next) return
	setWallet(next)
	receive()
	AsyncStorage.multiSet([
		[WALLET, JSON.stringify(next)],
		[SAVE, JSON.stringify(state)],
	]).catch(report)
}

export async function readSave() {
	try {
		return upgrade(
			JSON.parse((await AsyncStorage.getItem(SAVE)) ?? 'null') as State | null,
		)
	} catch (error) {
		report(error)
		return undefined
	}
}
export function writeSave(state: State) {
	AsyncStorage.setItem(SAVE, JSON.stringify(state)).catch(report)
}

const readFlag = async (key: string) =>
	(await AsyncStorage.getItem(key).catch(() => null)) === '1'
function writeFlag(key: string, value: boolean) {
	AsyncStorage.setItem(key, value ? '1' : '0').catch(report)
}
export const readSilent = () => readFlag(SILENT)
export const readUnsung = () => readFlag(UNSUNG)
export const writeSilent = (value: boolean) => {
	writeFlag(SILENT, value)
}
export const writeUnsung = (value: boolean) => {
	writeFlag(UNSUNG, value)
}

function report(error: unknown) {
	console.error('Tenochtitlan storage failed', error)
}

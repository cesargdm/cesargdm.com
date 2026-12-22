import type { Amounts } from '../game/rules'

export const PACKS = {
	canoe: { timber: 250, stone: 250 },
	caravan: { cacao: 3000 },
	tribute: {
		cacao: 5000,
		maize: 300,
		fish: 200,
		timber: 400,
		stone: 400,
		obsidian: 120,
		cloth: 120,
		pottery: 120,
	},
} as const satisfies Record<string, Amounts>
export type PackId = keyof typeof PACKS
export const PACK_IDS = Object.keys(PACKS) as PackId[]

const PREFIX = 'com.cesargdm.tenochtitlan.'
export const skuOf = (id: PackId) => PREFIX + id
export const packOf = (sku: string) => PACK_IDS.find((id) => skuOf(id) === sku)

export type Wallet = {
	/** Packs paid for and not opened yet. */
	packs: Partial<Record<PackId, number>>
	/** Store transactions already counted, so one is never counted twice. */
	counted: string[]
}
export const emptyWallet = (): Wallet => ({ packs: {}, counted: [] })

export function credit(
	wallet: Wallet,
	transaction: string,
	id: PackId,
	count: number,
): Wallet {
	if (wallet.counted.includes(transaction)) return wallet
	return {
		packs: { ...wallet.packs, [id]: (wallet.packs[id] ?? 0) + count },
		counted: [...wallet.counted, transaction],
	}
}

export function spend(wallet: Wallet, id: PackId): Wallet | undefined {
	const left = wallet.packs[id] ?? 0
	if (left < 1) return undefined
	return { ...wallet, packs: { ...wallet.packs, [id]: left - 1 } }
}

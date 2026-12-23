import {
	confirmOnDeviceIOS,
	createPurchaseFlow,
	describePurchaseFlowStatus,
	ErrorCode,
	getAvailablePurchases,
	useIAP,
} from 'expo-iap'
import type { Purchase } from 'expo-iap'
import { useEffect, useState } from 'react'
import { Platform } from 'react-native'

import { changeWallet } from '../store'

import { credit, PACK_IDS, packOf, skuOf } from './packs'
import type { PackId } from './packs'

async function grant(purchase: Purchase) {
	const id = packOf(purchase.productId)
	if (!id) throw new Error(`Unknown product ${purchase.productId}`)
	await changeWallet((wallet) =>
		credit(wallet, purchase.id, id, purchase.quantity ?? 1),
	)
}

/** A sale closes only after its pack is saved; unfinished ones come back at the next start. */
const flow = createPurchaseFlow({
	isConsumable: () => true,
	confirmWithBackend:
		Platform.OS === 'ios'
			? confirmOnDeviceIOS({ grant })
			: async (purchase) => {
					// Google Play lists a sale as its own until it is used up.
					const listed = (await getAvailablePurchases()).some(
						({ purchaseToken, purchaseState }) =>
							purchaseToken === purchase.purchaseToken &&
							purchaseState === 'purchased',
					)
					if (!listed)
						throw new Error(`Google Play lists no ${purchase.productId}`)
					await grant(purchase)
					return { status: 'entitled', alreadyGranted: false }
				},
})

export type Shop = ReturnType<typeof useShop>

export function useShop() {
	const [note, setNote] = useState<'pending' | 'later' | 'offline'>()
	const [buying, setBuying] = useState<PackId>()
	const { connected, products, fetchProducts, requestPurchase, reconnect } =
		useIAP({
			purchaseFlow: flow,
			onPurchaseFlowOutcome({ status }) {
				setBuying(undefined)
				const { key } = describePurchaseFlowStatus(status)
				setNote(
					status.status === 'entitled'
						? undefined
						: key === 'payment_pending'
							? 'pending'
							: 'later',
				)
			},
			onPurchaseError({ code }) {
				setBuying(undefined)
				setNote(
					code === ErrorCode.UserCancelled
						? undefined
						: code === ErrorCode.DeferredPayment
							? 'pending'
							: 'offline',
				)
			},
			onError() {
				setNote('offline')
			},
		})
	useEffect(() => {
		if (connected) void fetchProducts({ skus: PACK_IDS.map(skuOf) })
	}, [connected, fetchProducts])

	return {
		note,
		buying,
		priceOf: (id: PackId) =>
			products.find((product) => product.id === skuOf(id))?.displayPrice,
		retry() {
			if (connected) void fetchProducts({ skus: PACK_IDS.map(skuOf) })
			else void reconnect()
		},
		buy(id: PackId) {
			setBuying(id)
			setNote(undefined)
			requestPurchase({
				type: 'in-app',
				request: {
					apple: { sku: skuOf(id) },
					google: { skus: [skuOf(id)] },
				},
			}).catch(() => {
				// `onPurchaseError` has told the player.
				setBuying(undefined)
			})
		},
	}
}

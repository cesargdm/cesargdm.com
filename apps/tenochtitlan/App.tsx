import type { Locale } from '@city/locale'
import { getLocales } from 'expo-localization'
import { StatusBar } from 'expo-status-bar'
import { useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import type { Send } from './src/city/CityView'
import CityView from './src/city/CityView'
import type { Report } from './src/city/protocol'
import type { State } from './src/game/sim'
import Play from './src/Play'
import { useShop } from './src/shop/useShop'
import { hear } from './src/sound'
import Start from './src/Start'
import { COLOR } from './src/ui/kit'

const locale: Locale = getLocales()[0]?.languageCode === 'es' ? 'es' : 'en'

export default function App() {
	const send = useRef<Send>(null)
	const listen = useRef<(report: Report) => void>(null)
	/** Times the page has loaded; each one starts the screen over. */
	const [loads, setLoads] = useState(0)
	const [state, setState] = useState<State>()
	// Here, so that a sale the store settles late is counted on any screen.
	const shop = useShop()

	const city = {
		locale,
		send: (order: Parameters<Send>[0]) => send.current?.(order),
		listen,
	}
	return (
		<SafeAreaProvider>
			<StatusBar hidden />
			<View style={s.app}>
				<CityView
					ref={send}
					onReport={(report) => {
						if (report.type === 'loaded') setLoads((n) => n + 1)
						if (report.type === 'failed')
							console.error('Tenochtitlan city failed', report.message)
						if (report.type === 'air') hear(report)
						else listen.current?.(report)
					}}
				/>
				{state ? (
					<Play
						key={loads}
						{...city}
						state={state}
						shop={shop}
						onLeave={() => {
							setState(undefined)
						}}
					/>
				) : (
					<Start key={loads} {...city} ready={loads > 0} onStart={setState} />
				)}
			</View>
		</SafeAreaProvider>
	)
}

const s = StyleSheet.create({
	app: { flex: 1, backgroundColor: COLOR.ink },
})

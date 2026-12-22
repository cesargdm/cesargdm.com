import { buildCity } from '@city/city'
import { StatusBar } from 'expo-status-bar'
import { useState } from 'react'
import { Text, View } from 'react-native'

import CityView from './src/scene/CityView'

const CITY = { x: -120, z: -120, distance: 1250, heading: 62, pitch: 24 }

export default function App() {
	const [city] = useState(buildCity)
	const [note, setNote] = useState('loading')
	const [frames] = useState({ n: 0, since: performance.now() })
	return (
		<View style={{ flex: 1, backgroundColor: '#1c1813' }}>
			<StatusBar hidden />
			<CityView
				city={city}
				view={CITY}
				hour={15.6}
				onReady={() => {
					setNote('ready')
				}}
				onFrame={() => {
					if (++frames.n % 60) return
					const now = performance.now()
					setNote(`${Math.round(60_000 / (now - frames.since))} fps`)
					frames.since = now
				}}
				onError={(error) => {
					console.error(error)
					setNote(String(error))
				}}
			/>
			<Text style={{ color: 'white', position: 'absolute', left: 60, top: 20 }}>
				{note}
			</Text>
		</View>
	)
}

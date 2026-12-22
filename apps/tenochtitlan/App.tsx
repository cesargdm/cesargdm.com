import { StatusBar } from 'expo-status-bar'
import { useRef, useState } from 'react'
import { Text, View } from 'react-native'

import CityView from './src/city/CityView'
import type { CityHandle } from './src/city/CityView'

export default function App() {
	const city = useRef<CityHandle>(null)
	const [note, setNote] = useState('loading')
	return (
		<View style={{ flex: 1, backgroundColor: '#1c1813' }}>
			<StatusBar hidden />
			<CityView
				ref={city}
				locale="en"
				state={undefined}
				onReport={(report) => {
					console.error(JSON.stringify(report).slice(0, 600))
					setNote(report.type)
				}}
			/>
			<Text style={{ color: 'white', position: 'absolute', left: 60, top: 20 }}>
				{note}
			</Text>
		</View>
	)
}

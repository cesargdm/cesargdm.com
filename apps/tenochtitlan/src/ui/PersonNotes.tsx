import { DRIVES } from '@city/life'
import type { Portrait } from '@city/life'
import { doingNow, LIFE_COPY, tradeOf } from '@city/life-copy'
import type { Locale } from '@city/locale'
import { StyleSheet, View } from 'react-native'

import { Bar, COLOR, Say } from './kit'

/** Who someone is, what they are about and how they fare. */
export function PersonNotes({
	person,
	locale,
	wants,
}: {
	person: Portrait
	locale: Locale
	/** Whether to name the services their home goes without. */
	wants: boolean
}) {
	const copy = LIFE_COPY[locale]
	return (
		<>
			<Say color={COLOR.faint}>
				{tradeOf(locale, person)}, {copy.years(person.age)}
			</Say>
			<Say>
				{doingNow(locale, person)}. {copy.reasons[person.reason]}.
			</Say>
			<View style={s.drives}>
				{DRIVES.map((drive) => (
					<View key={drive} style={s.drive}>
						<Say as="small" color={COLOR.faint}>
							{copy.wellbeing[drive]}
						</Say>
						<Bar
							value={1 - person.drives[drive]}
							label={copy.wellbeing[drive]}
						/>
					</View>
				))}
			</View>
			{wants && person.lacks.length ? (
				<Say color={COLOR.red}>
					{person.lacks.map((need) => copy.lacks[need]).join('. ')}.
				</Say>
			) : null}
		</>
	)
}

const s = StyleSheet.create({
	drives: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
	drive: { width: '47%', gap: 4 },
})

/** Carves sculptures away from the page, which would stutter for seconds. */
import { SCULPTURES } from './pieces'
import { sculpt } from './sculpt'
import type { CarveOrder } from './statues'

addEventListener('message', ({ data }: MessageEvent<CarveOrder>) => {
	void sculpt(SCULPTURES[data.name], data.size).then((carving) => {
		postMessage(carving, {
			transfer: Object.values(carving).map((part) => part.buffer),
		})
	})
})

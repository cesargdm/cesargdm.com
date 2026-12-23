const FRAMES = 40
/** Milliseconds a frame above which it is too slow: 50 a second. */
const SLOW = 20
/** Rounds in a row before a cut, and before the first attempt to undo one. */
const PATIENCE = { slow: 2, fast: 8 }
const STEP = 0.8
const LEAST = 0.6
/** Milliseconds before cutting again after a cut that bought nothing. */
const RETRY = 30_000

/**
 * Chooses how many pixels to draw for each CSS pixel from how long frames
 * take. It undoes a cut that bought no speed, since the graphics card was not
 * what held the frames back, and waits longer each time going back up proves too much.
 */
export function createResolution(most: number) {
	let ratio = most
	let wait = PATIENCE.fast
	let sum = 0
	let count = 0
	let slow = 0
	let fast = 0
	let cut: { from: number; pace: number } | undefined
	let raised = false
	let rest = 0
	let patience = RETRY

	return (milliseconds: number) => {
		// A hidden tab or a one-off stall says nothing about the card.
		if (milliseconds > 250) return ratio
		if (rest > 0) {
			rest -= milliseconds
			return ratio
		}
		sum += milliseconds
		if (++count < FRAMES) return ratio
		const pace = sum / count
		sum = 0
		count = 0
		if (cut) {
			if (pace > cut.pace * 0.93) {
				ratio = cut.from
				cut = undefined
				rest = patience
				patience *= 2
				return ratio
			}
			cut = undefined
		}
		slow = pace > SLOW ? slow + 1 : 0
		fast = pace > SLOW ? 0 : fast + 1
		if (slow >= PATIENCE.slow && ratio > LEAST) {
			if (raised) wait *= 2
			raised = false
			cut = { from: ratio, pace }
			ratio = Math.max(LEAST, ratio * STEP)
			slow = 0
		} else if (fast >= wait && ratio < most) {
			ratio = Math.min(most, ratio / STEP)
			fast = 0
			raised = true
		}
		return ratio
	}
}

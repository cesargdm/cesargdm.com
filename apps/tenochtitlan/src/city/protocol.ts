import type { Portrait } from '@city/life'
import type { Locale } from '@city/locale'
import type { View } from '@city/places'
import type { Spell } from '@city/scene/weather'
import type { Building, Rect, WorldChange } from '@city/world'

import type { GameBuilding, Unit } from '../game/rules'
import type { State } from '../game/sim'

import type { Area } from './area'

/** A flat patch of colour, seen through whatever stands on it. */
export type Tile = Rect & { y: number; color: string }
export type Ghost = Rect & { kind: GameBuilding; y: number; allowed: boolean }
export type Circle = { x: number; z: number; radius: number }
export type Rank = {
	id: number
	unit: Unit
	side: 'mexica' | 'enemy'
	x: number
	z: number
	men: number
	facing: number
	marching: boolean
	name: string
	/** Share of its health left. */
	health: number
	chosen: boolean
}
export type Drawing = Partial<{
	tiles: Tile[]
	ghost: Ghost | null
	ring: Circle | null
	fires: { x: number; z: number }[]
	ranks: Rank[]
}>

/** The hour, how hard it rains, how high the camera stands and by what. */
export type Air = {
	hour: number
	rain: number
	height: number
	by?: { area: Area; near: number }
}

/** What the app tells the page that draws the city. */
export type Order =
	/** The city of 1519, or the one of a game. */
	| { type: 'show'; locale: Locale; state?: State }
	| { type: 'world'; change: WorldChange }
	| { type: 'draw'; drawing: Drawing }
	/** Where a plan is wanted, until a finger drags it elsewhere. */
	| { type: 'aim'; at: { x: number; z: number } | 'middle' | null }
	| { type: 'fly'; view: View }
	/** Brings what lies at one point of the screen to another. */
	| { type: 'slide'; from: [number, number]; to: [number, number] }
	| { type: 'select'; id: number | null }
	| { type: 'follow'; id: string | null }
	| { type: 'pace'; pace: number }
	| { type: 'year'; year: number }
	/** A Julian day, and the weather the annals set for it. */
	| { type: 'date'; date: number; spell?: Spell }

/** What the page reports back. */
export type Report =
	| { type: 'loaded' }
	| { type: 'shown' }
	| { type: 'failed'; message: string }
	| {
			type: 'pick'
			point: { x: number; z: number } | null
			screen: { x: number; y: number }
			building?: Building
			person?: Portrait
	  }
	/** The person followed, every so often. */
	| { type: 'person'; person: Portrait }
	| { type: 'place'; id: string }
	| { type: 'rank'; id: number }
	| { type: 'aim'; x: number; z: number }
	/** What there is to hear, every second. */
	| ({ type: 'air' } & Air)

import type { Vec2 } from '@city/geo'

import type { Province } from './provinces'
import { RANKS, unitRule } from './rules'
import type { Unit } from './rules'
import type { Game } from './sim'

export type Squad = {
	id: number
	unit: Unit
	side: 'mexica' | 'enemy'
	x: number
	z: number
	men: number
	health: number
	/** 0 to 100; at 15 they break and run. */
	morale: number
	/** Taken alive over its life, which is how warriors rose. */
	captives: number
	path: Vec2[]
	target?: number
	/** Seconds until the skill is ready, and while it still works. */
	rest: number
	skill: number
	/** Off on an expedition. */
	away?: boolean
	/** Turned towards, radians, for whoever draws it. */
	facing?: number
	/** Commoners who rose to the eagles: they go home as commoners. */
	risen?: true
}
export type Expedition = {
	to: Province
	squads: number[]
	arrives: number
	returns: number
	fought?: boolean
}

export const SKILL_SECONDS = 8
const SKILL_REST = 40
/** Foot of the great temple, where an enemy wins by burning it. */
export const TEMPLE: Vec2 = [-275, 12]
const SIEGE_SECONDS = 25
/** Metres from the temple within which an enemy slows to be seen and met. */
const NEAR = 250

export const mustered = (game: Game) =>
	game.state.squads.filter((s) => s.side === 'mexica')

export const rankOf = (squad: Squad) =>
	RANKS.findLastIndex((least) => squad.captives >= least)

function might(game: Game, squad: Squad) {
	let power = 1 + rankOf(squad) * 0.12
	if (squad.side === 'mexica') {
		if (game.state.clan === 'huitznahuac') power *= 1.1
		power *= game.boon('huitzilopochtli')
		if (game.has('atlatl')) power *= 1.2
		power *= 1 + game.rank('tlacateccatl') * 0.08
	}
	return power * (0.6 + squad.morale / 200)
}

/** What a squad weighs in a battle far away. */
export function strengthOf(game: Game, squad: Squad) {
	const { attack, armour } = unitRule(squad.unit)
	const guard = 1 + armour + (game.has('armour') ? 0.15 : 0)
	return squad.men * attack * guard * might(game, squad)
}

/** A route over streets or canals, ending as near as the way allows. */
function route(
	game: Game,
	squad: Squad,
	x: number,
	z: number,
	prey?: Squad,
): Vec2[] {
	const { world } = game
	const { mode } = unitRule(squad.unit)
	const from = world.nearestNode(squad.x, squad.z, mode)
	const to = world.nearestNode(x, z, mode)
	const nodes = world.findPath(from, to, mode)
	if (!nodes) return []
	const path = nodes.map((id): Vec2 => [world.nodes[id]!.x, world.nodes[id]!.z])
	// Skip a first step that would lead back the way they came.
	const [first, second] = path
	if (
		first &&
		second &&
		Math.hypot(second[0] - squad.x, second[1] - squad.z) <
			Math.hypot(second[0] - first[0], second[1] - first[1])
	)
		path.shift()
	const ground = world.groundAt(x, z)
	const reachable = mode === 'walk' ? ground : !ground
	// Where a foe stands on the same ways, one can follow, even mid-causeway.
	const follows = prey && unitRule(prey.unit).mode === mode
	const last = path.at(-1)
	if (
		last &&
		(follows || (reachable && Math.hypot(last[0] - x, last[1] - z) < 60))
	)
		path.push([x, z])
	return path
}

export function order(game: Game, ids: number[], x: number, z: number) {
	const enemy = game.state.squads.find(
		(s) => s.side === 'enemy' && Math.hypot(s.x - x, s.z - z) < 20,
	)
	for (const [i, squad] of mustered(game)
		.filter((s) => ids.includes(s.id) && !s.away)
		.entries()) {
		delete squad.target
		if (enemy) squad.target = enemy.id
		squad.path = route(
			game,
			squad,
			x + (enemy ? 0 : ((i % 3) - 1) * 9),
			z + (enemy ? 0 : Math.floor(i / 3) * 9),
			enemy,
		)
	}
}

export function spendSkill(game: Game, id: number) {
	const squad = game.state.squads.find((s) => s.id === id)
	if (!squad || squad.rest > 0) return
	squad.skill = SKILL_SECONDS
	squad.rest = SKILL_REST
}

const gap = (a: Squad, b: Squad) => Math.hypot(a.x - b.x, a.z - b.z)

function walk(squad: Squad, seconds: number) {
	let left =
		unitRule(squad.unit).speed *
		seconds *
		(squad.skill > 0 && unitRule(squad.unit).skill === 'charge' ? 1.6 : 1)
	while (left > 0 && squad.path[0]) {
		const [x, z] = squad.path[0]
		const dx = x - squad.x
		const dz = z - squad.z
		const length = Math.hypot(dx, dz)
		if (length > 0.1) squad.facing = Math.atan2(-dz, dx)
		if (length <= left) {
			squad.x = x
			squad.z = z
			squad.path.shift()
		} else {
			squad.x += (dx / length) * left
			squad.z += (dz / length) * left
		}
		left -= length
	}
}

function strike(game: Game, squad: Squad, foe: Squad, seconds: number) {
	const own = unitRule(squad.unit)
	const other = unitRule(foe.unit)
	const close = gap(squad, foe) < 14
	let damage = squad.men * own.attack * 0.16 * might(game, squad) * seconds
	// Slings and darts tell from afar, blades up close.
	if (own.range > 20 && close) damage *= 0.55
	if (squad.skill > 0)
		damage *= own.skill === 'volley' || own.skill === 'charge' ? 1.8 : 1.1
	let armour = other.armour
	if (foe.side === 'mexica' && game.has('armour')) armour += 0.12
	if (foe.skill > 0 && other.skill === 'hold') armour += 0.35
	damage *= 1 - Math.min(0.8, armour)
	const before = foe.men
	foe.health -= damage
	foe.men = Math.max(0, Math.ceil(foe.health / other.hp))
	const fallen = before - foe.men
	foe.morale -= (fallen / other.men) * 70
	squad.morale = Math.min(100, squad.morale + (fallen / other.men) * 25)
	if (squad.side === 'mexica' && fallen && close) {
		const share = squad.skill > 0 && own.skill === 'capture' ? 0.8 : 0.35
		for (let i = 0; i < fallen; i++)
			if (game.roll() < share) {
				squad.captives++
				game.state.captives++
			}
	}
}

/** Moves and fights every squad on the map for a slice of time. */
export function battle(game: Game, seconds: number) {
	const { state } = game
	const enemies = state.squads.filter((s) => s.side === 'enemy')
	const own = mustered(game).filter((s) => !s.away)
	for (const squad of [...own, ...enemies]) {
		squad.rest = Math.max(0, squad.rest - seconds)
		squad.skill = Math.max(0, squad.skill - seconds)
		if (squad.men <= 0) continue
		const { range, mode } = unitRule(squad.unit)
		// Boats fight from the canal, so everyone can reach the bank.
		const reach = Math.max(range, mode === 'canoe' ? 45 : 14)
		const foes = squad.side === 'enemy' ? own : enemies
		let foe: Squad | undefined
		for (const other of foes)
			if (other.men > 0 && (!foe || gap(squad, other) < gap(squad, foe)))
				foe = other
		const chosen = foes.find((s) => s.id === squad.target && s.men > 0)
		if (squad.target !== undefined && !chosen) delete squad.target
		if (chosen) foe = chosen
		const meets =
			foe &&
			gap(squad, foe) <=
				Math.max(reach, unitRule(foe.unit).mode === 'canoe' ? 40 : 0)
		if (
			foe &&
			meets &&
			(squad.side === 'enemy' || chosen || !squad.path.length)
		) {
			squad.facing = Math.atan2(-(foe.z - squad.z), foe.x - squad.x)
			strike(game, squad, foe, seconds)
			if (squad.side === 'enemy' && squad.rest === 0 && squad.men > 8) {
				squad.skill = SKILL_SECONDS
				squad.rest = SKILL_REST * 1.5
			}
			if (chosen) squad.path = []
		} else if (chosen && !squad.path.length)
			squad.path = route(game, squad, chosen.x, chosen.z, chosen)
		else if (squad.side === 'enemy') {
			if (
				!squad.path.length &&
				Math.hypot(squad.x - TEMPLE[0], squad.z - TEMPLE[1]) > 45
			)
				squad.path = route(game, squad, ...TEMPLE)
			// A causeway at fighting pace would outlast a reign.
			const hurries =
				Math.hypot(squad.x - TEMPLE[0], squad.z - TEMPLE[1]) > NEAR &&
				!(foe && gap(squad, foe) < 100)
			walk(squad, seconds * (hurries ? 8 : 0.7))
			// With no way in, they lose heart and go home.
			if (
				!squad.path.length &&
				Math.hypot(squad.x - TEMPLE[0], squad.z - TEMPLE[1]) > 320
			)
				squad.morale -= seconds * 1.5
		} else if (squad.path.length) walk(squad, seconds)
		else if (!enemies.some((s) => gap(s, squad) < 300)) {
			// At rest in the city: wounds heal and spirits recover.
			const { men, hp } = unitRule(squad.unit)
			squad.morale = Math.min(100, squad.morale + seconds * 0.25)
			squad.health = Math.min(men * hp, squad.health + seconds * hp * 0.05)
			squad.men = Math.ceil(squad.health / hp)
		}
	}
	const near = enemies.filter(
		(s) =>
			s.men > 0 &&
			!s.path.length &&
			Math.hypot(s.x - TEMPLE[0], s.z - TEMPLE[1]) < 320,
	)
	state.siege = near.length ? state.siege + seconds : 0
	const gone = (s: Squad) => s.men <= 0 || (s.side === 'enemy' && s.morale < 15)
	for (const squad of state.squads)
		if (gone(squad) && squad.side === 'mexica')
			game.tell('fallen', squad.unit, [squad.x, squad.z])
	if (state.squads.some(gone))
		state.squads = state.squads.filter((s) => !gone(s))
	if (enemies.length && !state.squads.some((s) => s.side === 'enemy')) {
		state.prestige += 4
		game.tell('repelled')
	}
	if (state.siege > SIEGE_SECONDS) game.sack()

	for (const expedition of state.expeditions) {
		if (!expedition.fought && state.day >= expedition.arrives) {
			expedition.fought = true
			game.arrive(expedition)
		}
		if (state.day >= expedition.returns)
			for (const squad of state.squads)
				if (expedition.squads.includes(squad.id)) delete squad.away
	}
	state.expeditions = state.expeditions.filter((e) => state.day < e.returns)
}

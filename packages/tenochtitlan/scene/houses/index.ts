import type { BuildingKind } from '../../world'
import type { HouseModel } from '../kit'

import { ahuehuete } from './ahuehuete'
import { amantla } from './amantla'
import { armoury } from './armoury'
import { brazier } from './brazier'
import { compound } from './compound'
import { cuicacalli } from './cuicacalli'
import { farm } from './farm'
import { fishery } from './fishery'
import { fountain } from './fountain'
import { garden } from './garden'
import { granary } from './granary'
import { house } from './house'
import { hut } from './hut'
import { magueyes } from './magueyes'
import { noble } from './noble'
import { pochteca } from './pochteca'
import { potter } from './potter'
import { saltworks } from './saltworks'
import { shipyard } from './shipyard'
import { statue } from './statue'
import { stoneyard } from './stoneyard'
import { teccalli } from './teccalli'
import { telpochcalli } from './telpochcalli'
import { temazcal } from './temazcal'
import { temple } from './temple'
import { tianquiztli } from './tianquiztli'
import { watchtower } from './watchtower'
import { weaver } from './weaver'
import { woodyard } from './woodyard'

export const HOUSE_MODELS: Record<
	Exclude<BuildingKind, 'landmark'>,
	HouseModel
> = {
	compound,
	house,
	hut,
	noble,
	temple,
	farm,
	fishery,
	saltworks,
	granary,
	woodyard,
	stoneyard,
	magueyes,
	weaver,
	potter,
	armoury,
	amantla,
	pochteca,
	tianquiztli,
	fountain,
	temazcal,
	telpochcalli,
	cuicacalli,
	teccalli,
	shipyard,
	garden,
	watchtower,
	ahuehuete,
	brazier,
	statue,
}

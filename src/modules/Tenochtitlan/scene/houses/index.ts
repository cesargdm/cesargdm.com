import type { BuildingKind } from '@/lib/tenochtitlan/world'

import type { HouseModel } from '../kit'

import { compound } from './compound'
import { house } from './house'
import { hut } from './hut'
import { noble } from './noble'
import { temple } from './temple'

export const HOUSE_MODELS: Record<
	Exclude<BuildingKind, 'landmark'>,
	HouseModel
> = { hut, house, compound, noble, temple }

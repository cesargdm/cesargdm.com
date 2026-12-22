import type { LandmarkModel } from '../kit'

import { acachinanco } from './acachinanco'
import { axayacatl } from './axayacatl'
import { ballcourt } from './ballcourt'
import { calmecac } from './calmecac'
import { cuauhxicalco } from './cuauhxicalco'
import { eagles } from './eagles'
import { ehecatl } from './ehecatl'
import { market } from './market'
import { moctezuma } from './moctezuma'
import { redTempleNorth } from './red-temple-north'
import { redTempleSouth } from './red-temple-south'
import { sunTemple } from './sun-temple'
import { temploMayor } from './templo-mayor'
import { tezcatlipoca } from './tezcatlipoca'
import { tlatelolcoTemple } from './tlatelolco-temple'
import { totocalli } from './totocalli'
import { tzompantli } from './tzompantli'

export const LANDMARK_MODELS: Record<string, LandmarkModel> = {
	'templo-mayor': temploMayor,
	ehecatl,
	ballcourt,
	tzompantli,
	cuauhxicalco,
	eagles,
	'red-temple-north': redTempleNorth,
	'red-temple-south': redTempleSouth,
	tezcatlipoca,
	'sun-temple': sunTemple,
	calmecac,
	moctezuma,
	axayacatl,
	totocalli,
	'tlatelolco-temple': tlatelolcoTemple,
	market,
	acachinanco,
}

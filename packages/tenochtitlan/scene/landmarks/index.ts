import type { LandmarkModel } from '../kit'

import { acachinanco } from './acachinanco'
import { axayacatl } from './axayacatl'
import { ballcourt } from './ballcourt'
import { calmecac } from './calmecac'
import { coacalco } from './coacalco'
import { cuauhxicalco } from './cuauhxicalco'
import { eagles } from './eagles'
import { ehecatl } from './ehecatl'
import { market } from './market'
import { moctezuma } from './moctezuma'
import { redTempleNorth } from './red-temple-north'
import { redTempleSouth } from './red-temple-south'
import { serpentTemple } from './serpent-temple'
import { sunTemple } from './sun-temple'
import { temploMayor } from './templo-mayor'
import { teotlalpan } from './teotlalpan'
import { tezcatlipoca } from './tezcatlipoca'
import { tlacochcalco } from './tlacochcalco'
import { tlatelolcoTemple } from './tlatelolco-temple'
import { totocalli } from './totocalli'
import { tozpalatl } from './tozpalatl'
import { tzompantli } from './tzompantli'
import { yopico } from './yopico'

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
	teotlalpan,
	yopico,
	coacalco,
	tlacochcalco,
	tozpalatl,
	'serpent-temple': serpentTemple,
}

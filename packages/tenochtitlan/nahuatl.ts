import type { Trade } from './life'
import type { BuildingKind } from './world'

/** Only words found in a dictionary of Classical Nahuatl (nahuatl.wired-humanities.org). */
export const NAHUATL_KINDS: Partial<Record<BuildingKind, string>> = {
	hut: 'xacalli',
	house: 'calli',
	noble: 'tecpancalli',
	temple: 'teocalli',
	granary: 'cuezcomatl',
	tianquiztli: 'tianquiztli',
	temazcal: 'temazcalli',
	telpochcalli: 'telpochcalli',
	cuicacalli: 'cuicacalli',
	teccalli: 'teccalli',
	garden: 'xochitla',
	ahuehuete: 'ahuehuetl',
}

export const NAHUATL_TRADES: Partial<Record<Trade, string>> = {
	porter: 'tlamama',
	priest: 'tlamacazqui',
	fisher: 'michmani',
	steward: 'calpixqui',
	woodworker: 'cuauhxinqui',
	potter: 'zoquichiuhqui',
	featherworker: 'amantecatl',
	merchant: 'pochtecatl',
	warrior: 'yaoquizqui',
	scribe: 'tlacuilo',
}

/** The twenty day signs, from the first. */
export const NAHUATL_SIGNS =
	'Cipactli Ehecatl Calli Cuetzpalin Coatl Miquiztli Mazatl Tochtli Atl Itzcuintli Ozomatli Malinalli Acatl Ocelotl Cuauhtli Cozcacuauhtli Ollin Tecpatl Quiahuitl Xochitl'.split(
		' ',
	)

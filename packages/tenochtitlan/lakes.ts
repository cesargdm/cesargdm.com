import type { LatLon } from './geo'

/**
 * Shore of the joined lakes (Zumpango, Xaltocan, Texcoco, Xochimilco, Chalco)
 * at their late-rainy-season level, traced through the documented lakeside
 * towns. Between towns it is an interpolation: the drained bed has subsided
 * by metres, so no modern contour reproduces it.
 */
export const LAKE_SHORE: LatLon[] = [
	// West shore, Tepeyac to Coyoacan
	[19.4835, -99.1135], // Tepeyac
	[19.488, -99.125],
	[19.496, -99.138],
	[19.503, -99.152], // toward Tenayuca
	[19.494, -99.162],
	[19.482, -99.172], // Azcapotzalco landing
	[19.468, -99.178],
	[19.456, -99.1795], // Tlacopan / Popotla
	[19.443, -99.178],
	[19.431, -99.1755],
	[19.4215, -99.1765], // Chapultepec
	[19.41, -99.1745],
	[19.394, -99.173], // Atlacuihuayan
	[19.375, -99.17], // Mixcoac
	[19.36, -99.158],
	[19.353, -99.149], // Huitzilopochco
	[19.342, -99.147],
	[19.325, -99.147],
	[19.305, -99.143],
	[19.285, -99.135],
	[19.27, -99.117], // Xochimilco
	[19.257, -99.095],
	[19.246, -99.06],
	[19.24, -99.02],
	[19.228, -98.985], // Ayotzinco side
	[19.235, -98.935],
	[19.258, -98.903], // Chalco
	[19.285, -98.905],
	[19.295, -98.94],
	[19.292, -98.98],
	[19.298, -99.02],
	[19.312, -99.055],
	[19.327, -99.088],
	[19.337, -99.106], // Culhuacan
	[19.352, -99.117], // Mexicaltzingo
	[19.363, -99.108],
	[19.364, -99.085], // Iztapalapa
	[19.363, -99.05],
	[19.37, -99.01],
	[19.383, -98.985],
	[19.41, -98.97], // Chimalhuacan
	[19.432, -98.957],
	[19.443, -98.93],
	[19.47, -98.92],
	[19.51, -98.913], // Texcoco landing
	[19.55, -98.925], // Atenco
	[19.59, -98.945],
	[19.607, -98.975], // Tepexpan
	[19.625, -99],
	[19.665, -98.99],
	[19.71, -98.995], // Xaltocan basin
	[19.75, -99.02],
	[19.79, -99.06], // Zumpango
	[19.8, -99.12],
	[19.765, -99.155],
	[19.725, -99.15],
	[19.69, -99.11],
	[19.655, -99.08],
	[19.615, -99.055], // Ecatepec
	[19.585, -99.047],
	[19.553, -99.062], // Tulpetlac
	[19.52, -99.085],
	[19.498, -99.103],
]

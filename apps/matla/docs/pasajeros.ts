import { C, H, L, Lh, M, P, Q, S, TREN, n0, n1, n2, pc, r2 } from '../cifras'

import * as c from './comunes'
import type { Documento } from './tipos'
const mes = (camiones: number, precio: number) => camiones * precio * 2 * 22
const HOY = c.HOY
export default {
	archivo: 'matla-pasajeros',
	publico: 'Pasajeros',
	titulo: 'Matla para pasajeros',
	bajada: 'Qué cambia en tu viaje, cuánto pagarías y cómo pedir que se haga',
	s: [
		{
			t: 'Lo esencial',
			r: 'Matla en un minuto',
			l: [
				{
					t: 'Un pasaje y llegas',
					frase:
						'Matla es una propuesta para ordenar los autobuses del Valle de Toluca.',
					d: [
						'La hizo una persona con datos públicos y ayuda de IA. No es del gobierno, todavía no existe y nadie consultó a los pasajeros. Este documento sirve para que sepas qué pedir y qué preguntar.',
					],
					cifras: [
						[`$${C.tarifa}`, 'por viaje, con transbordos'],
						[String(c.LINEAS.length), 'líneas en 16 municipios'],
						['90 min', 'para cambiar de autobús sin pagar'],
						['1', 'tarjeta para toda la red'],
					],
					puntos: [
						[
							'Lo que mejora',
							'Pagas una sola vez aunque cambies de autobús. El ahorro grande es de quien hoy toma dos o más.',
						],
						[
							'Lo que cuesta',
							`Transbordas más, y ${pc(Q.mas_lento)} de los viajes tarda más que hoy. Además, necesita dinero público.`,
						],
					],
					f: ['sitio'],
				},
				c.mapaHoy,
				c.mapaMatla,
			],
		},
		{
			t: 'Tu viaje',
			r: 'Qué mejora, qué empeora y cómo se usa',
			l: [
				{
					t: 'Qué cambia en tu viaje',
					frase: 'Lo que más cambia es lo que pagas. El tiempo casi no cambia.',
					d: [
						c.rapidez,
						'Son promedios de todo el Valle y suponen que hoy pasa un camión por ruta cada 12 minutos o menos, donde se llenan. Tu viaje puede mejorar más o empeorar. Puedes verlo línea por línea en el simulador.',
					],
					vis: {
						k: 'tabla',
						cab: ['En promedio', 'Hoy', 'Matla'],
						w: [6.1, 3, 3],
						filas: [
							[
								'Lo que pagas por viaje',
								'$' + n2(C.hoy_gasto),
								'$' + n2(C.tarifa),
							],
							[
								'Espera en la parada',
								n1(H.espera) + ' min',
								n1(M.espera) + ' min',
							],
							[
								'No caben en el primer autobús',
								n1(H.dejados * 100) + ' de cada 100',
								n1(M.dejados * 100) + ' de cada 100',
							],
							[
								'Viaje de puerta a puerta, todo el día',
								n1(H.min_todos) + ' min',
								n1(M.min_todos) + ' min',
							],
							[
								'El mismo viaje, en hora pico',
								n1(c.pico.hoy) + ' min',
								n1(c.pico.matla) + ' min',
							],
							[
								'De 9 a 13 h',
								n1(H.min_franja[1]) + ' min',
								n1(M.min_franja[1]) + ' min',
							],
							[
								'Después de las 20 h',
								n1(H.min_franja[3]) + ' min',
								n1(M.min_franja[3]) + ' min',
							],
						],
					},
					pie: 'Simulación de un martes completo. El viaje cuenta a quien hace todo el camino a pie.',
					f: ['sitio'],
				},
				{
					t: 'Lo que no te va a gustar',
					frase: 'Preferimos decirlo desde ahora.',
					d: [
						`Las paradas fijas quitan la costumbre de bajar en cualquier esquina. A cambio, el autobús avanza sin frenar cada cuadra. ${r2(Q.sin_parada)} personas perderían una parada que hoy tienen a menos de 800 metros.`,
					],
					cifras: [
						[pc(Q.mas_lento), 'de los viajes tarda más, hora pico'],
						[`${n2(H.transb)} → ${n2(M.transb)}`, 'transbordos por viaje'],
						[
							`${pc(Lh.directo)} → ${pc(L.directo)}`,
							'viajes sin transbordo, hora pico',
						],
					],
					puntos: [
						[
							'Paradas fijas',
							'El autobús ya no para donde le hagas la señal. De noche sí puedes pedir bajar entre paradas.',
						],
						[
							'Tu ruta puede cambiar',
							'Algunas rutas directas de hoy se vuelven dos tramos. El segundo no se paga.',
						],
						[
							'Tardará años',
							`El piloto tiene ${S.piloto.lineas} líneas. Las demás dependen de que funcione.`,
						],
						[
							'La espera de noche',
							'A partir de las 9 pasan menos autobuses. La app avisa cuánto falta.',
						],
					],
					f: ['sitio'],
				},
				c.equidad,
				{
					t: 'Cómo se usa',
					d: [
						'La tarjeta también sirve para dos personas: pagas dos pasajes con ella. Si no tienes tarjeta, puedes pagar con tarjeta bancaria o teléfono.',
					],
					orden: true,
					puntos: [
						[
							'Mira tu línea',
							'En la app o en el poste. La letra dice la zona y el color, la troncal o el rumbo.',
						],
						[
							'Espera en la parada',
							'El poste y la app muestran cuántos minutos faltan.',
						],
						[
							'Pasa la tarjeta',
							`Se cobran $${C.tarifa}. En las estaciones troncales pagas antes de subir.`,
						],
						[
							'Transborda sin pagar',
							'Tienes 90 minutos para subir a otra línea con el mismo pasaje.',
						],
						[
							'Pide la bajada',
							'Botón en cada puerta y anuncio de voz antes de cada parada.',
						],
						[
							'Califica el viaje',
							'Un reporte desde la app llega a la red y se publica cuántos se resolvieron.',
						],
					],
					f: ['sitio'],
				},
				{
					t: 'Cómo leer el número de línea',
					frase: 'La letra te dice el rumbo antes de ver el mapa.',
					d: [
						'Todas las líneas están al final de este documento, con cada cuánto pasan en hora pico.',
					],
					vis: {
						k: 'tabla',
						cab: ['Letra', 'Zona', 'Líneas', 'Ejemplo'],
						w: [1.4, 3, 1.7, 6],
						filas: (
							[
								['M', 'Troncal'],
								['N', 'Norte'],
								['O', 'Oriente'],
								['S', 'Sur'],
								['P', 'Poniente'],
								['C', 'Ciudad'],
							] as const
						).map(([k, n]) => {
							const l = c.LINEAS.filter((x) => x.cod.startsWith(k))
							return [k, n, String(l.length), `${l[0].cod}, ${l[0].n}`]
						}),
					},
				},
				c.troncales,
			],
		},
		{
			t: 'Tu dinero',
			r: 'Tarifa, descuentos y ahorro',
			l: [
				{
					t: 'Cuánto ahorrarías',
					frase:
						'Si tomas un solo camión, muy poco. Si tomas dos o más, mucho.',
					d: [
						`La cuenta usa ida y vuelta, 22 días al mes, y la tarifa mínima de hoy, $${HOY} por camión. Si hoy pagas más por distancia, ahorras más.`,
						`${pc(Q.un_pasaje)} de los viajes de hoy usa un solo camión.`,
					],
					vis: {
						k: 'tabla',
						cab: [
							'Camiones que tomas por viaje',
							'Hoy pagas al mes',
							'Con Matla',
							'Ahorras al mes',
							'Ahorras al año',
						],
						w: [3.7, 2.3, 1.9, 2.1, 2.1],
						filas: [1, 2, 3].map((n) => [
							String(n),
							c.pesos(mes(n, HOY)),
							c.pesos(mes(1, C.tarifa)),
							c.pesos(mes(n, HOY) - mes(1, C.tarifa)),
							c.pesos((mes(n, HOY) - mes(1, C.tarifa)) * 12),
						]),
					},
					pie: 'Ida y vuelta, 22 días al mes, tarifa general.',
					f: ['sitio'],
				},
				{
					t: 'La tarifa completa',
					d: [
						'La tarifa es parte de la propuesta. Si el proyecto avanza, la define la autoridad y debe explicar cualquier aumento.',
						'El medio pasaje se activa una vez en la tarjeta y no pide trámite cada año.',
					],
					vis: {
						k: 'tabla',
						cab: ['Quién', 'Pasaje', 'Transbordos en 90 min'],
						w: [6.1, 3, 3],
						filas: [
							['General', '$' + n2(C.tarifa), 'Incluidos'],
							['Estudiantes', '$' + n2(C.tarifa / 2), 'Incluidos'],
							['Personas mayores', '$' + n2(C.tarifa / 2), 'Incluidos'],
							[
								'Personas con discapacidad',
								'$' + n2(C.tarifa / 2),
								'Incluidos',
							],
							['Hoy, tarifa mínima', '$' + n2(HOY), 'Se paga cada camión'],
						],
					},
					f: ['sitio'],
				},
			],
		},
		{
			t: 'Tu parada',
			r: 'Dónde queda, cómo es y quién puede usarla',
			l: [
				c.paradasAuditoria,
				c.plantas[0],
				c.plantas[1],
				...c.renders,
				{
					t: 'Para que cualquiera pueda subir',
					d: [
						'Si una parada o un autobús no cumple, debe aparecer en la app antes de que salgas de tu casa.',
					],
					puntos: [
						[
							'Silla de ruedas y carriola',
							'Andén al nivel del piso en estaciones y rampa plegable en autobuses locales. Dos lugares por unidad.',
						],
						[
							'Si no ves o ves poco',
							'Guía en el piso, anuncios de voz dentro y fuera, y letras grandes en los postes.',
						],
						[
							'Personas mayores',
							'Bancas con respaldo, menos escalones y medio pasaje.',
						],
						[
							'Con niños o bolsas',
							'Espacio libre junto a la puerta central y tiempo suficiente para subir.',
						],
					],
					f: ['norma'],
				},
				{
					t: 'Viajar con menos miedo',
					frase:
						'En el país, 62.4 % de la gente se siente insegura en el transporte público.',
					d: [
						'Ninguna de estas medidas acaba sola con la violencia. Hacen que haya luz, testigos y alguien que responda. Por eso pedimos que los reportes y sus resultados sean públicos.',
					],
					puntos: [
						[
							'Parada con luz',
							'Encendida toda la noche y sin rincones, visible desde la calle.',
						],
						[
							'Menos tiempo parado',
							'Saber cuándo llega el autobús te deja esperar en otro lugar.',
						],
						[
							'Bajar cerca de casa',
							'De noche, quien lo pida baja entre paradas en las líneas locales.',
						],
						[
							'Botón y cámaras',
							'Aviso al centro de control, que conoce la posición del autobús.',
						],
						[
							'Chofer con sueldo fijo',
							'No corre por el pasaje ni carga efectivo.',
						],
						['Reporte con respuesta', 'Folio, plazo y resultado publicado.'],
					],
					f: ['ensu'],
				},
			],
		},
		{
			t: 'El tren y la app',
			r: 'Cómo llegar a El Insurgente y qué hace el teléfono',
			l: [
				{
					t: 'Cómo llegar al tren',
					frase: `Con Matla, ${n0(TREN.gente.matla[30] * 100)} de cada 100 personas llegan a una estación en 30 minutos o menos.`,
					d: [
						`Hoy son ${n0(TREN.gente.base[30] * 100)} de cada 100. A Zinacantepec solo llega una línea y la terminal de Toluca Centro no está diseñada; son pendientes.`,
						'El tren cuesta de $15 a $20 entre estaciones del Valle y $90 de Toluca Centro a Observatorio. Abre entre semana de 5:00 a 22:30. Hoy no descuenta el camión: proponemos que el transbordo no se cobre completo.',
					],
					vis: {
						k: 'tabla',
						cab: ['Estación', 'Líneas que te dejan ahí'],
						w: [2.8, 9.3],
						filas: TREN.est.map((e: { n: string; lineas: string[] }) => [
							e.n,
							e.lineas.join(', '),
						]),
					},
					pie: 'Líneas con parada a 400 metros o menos de la estación.',
					f: ['trentar', 'trenhor', 'sitio'],
				},
				{
					t: 'Tren o M3',
					frase: 'El tren es el expreso. M3 para en el camino.',
					d: [
						'M3 Axolote sigue el mismo rumbo que el tren y pasa junto a las cuatro estaciones del Valle. No están simulados los viajes a la Ciudad de México.',
					],
					vis: {
						k: 'tabla',
						cab: ['', 'El Insurgente', 'M3 Axolote'],
						w: [3.3, 4.4, 4.4],
						filas: [
							[
								'Conviene para',
								'Cruzar el Valle o ir a la Ciudad de México',
								'Llegar a puntos entre estaciones',
							],
							[
								'Paradas en el Valle',
								'4',
								`Cada ${n0(P.M.ahora)} metros, más o menos`,
							],
							[
								'Precio',
								'$15 a $20 dentro del Valle',
								`$${C.tarifa}, con transbordos`,
							],
						],
					},
					f: ['trentar'],
				},
				{
					t: 'La app te lleva',
					frase:
						'Ya hay un prototipo que puedes probar en transportedetoluca.cesargdm.com/app/',
					d: [
						'El prototipo usa las líneas y horarios simulados. No muestra autobuses reales, porque la red todavía no existe.',
						'La app debe funcionar sin crear cuenta. El historial de viajes se queda en tu teléfono.',
					],
					puntos: [
						[
							'Busca tu ruta',
							'Escribes a dónde vas y compara opciones por tiempo, caminata y transbordos.',
						],
						[
							'Mira cuánto falta',
							'Minutos para el siguiente autobús en tu parada.',
						],
						[
							'Paga y recarga',
							'Saldo, pasajes y tiempo que queda para transbordar.',
						],
						[
							'Reporta',
							'Un autobús que no pasó, una lámpara fundida o un mal trato.',
						],
					],
					f: ['sitio'],
				},
			],
		},
		{
			t: 'Cómo exigirlo',
			r: 'Qué pedir, a quién y con qué palabras',
			l: [
				{ ...c.calendario, t: 'Cuándo pasaría' },
				{
					t: 'Qué pedir primero',
					frase: 'No hace falta esperar a la red completa.',
					d: ['Estas peticiones sirven aunque Matla nunca se construya.'],
					orden: true,
					puntos: [
						[
							'Que cuenten',
							'Cuántos autobuses circulan, cuántas personas suben y dónde paran. Y que lo publiquen.',
						],
						[
							'Que haya paradas',
							'Fijas, con luz, techo y nombre, empezando por las que más se usan.',
						],
						[
							'Que el transbordo no se pague',
							'En todas las rutas de hoy, y también al tren.',
						],
						[
							'Que haya metas públicas',
							'Puntualidad, espera y quejas resueltas, por ruta y cada mes.',
						],
						[
							'Que nos consulten',
							'Un consejo de pasajeros con voto en rutas y tarifa.',
						],
						[
							'Que haya acuerdo',
							'Con choferes y dueños, para que nadie se quede sin salida.',
						],
					],
				},
				{
					t: 'A quién decirle',
					d: [
						'Guarda siempre el folio o el sello de recibido. Una petición por escrito obliga a responder; un comentario en redes, no.',
					],
					vis: {
						k: 'tabla',
						cab: ['Quién', 'Qué le toca', 'Cómo'],
						w: [3.4, 4.7, 4],
						filas: [
							[
								'Secretaría de Movilidad del Estado',
								'Rutas, concesiones y tarifas',
								'Escrito con copia y acuse',
							],
							[
								'Tu ayuntamiento',
								'Calles, banquetas, luz y carriles',
								'Oficialía de partes o cabildo abierto',
							],
							[
								'Tu diputada o diputado local',
								'Ley y presupuesto',
								'Escrito firmado por vecinos',
							],
							[
								'Unidad de transparencia',
								'Entregar documentos y datos',
								'Plataforma Nacional de Transparencia',
							],
							[
								'Tu colonia, escuela o trabajo',
								'Juntar casos y firmas',
								'Una lista de rutas, horas y problemas',
							],
						],
					},
					f: ['edomex'],
				},
				{
					t: 'Una carta lista para copiar',
					frase: 'Cambia lo que está entre corchetes.',
					d: [
						'«[Lugar y fecha]. A la Secretaría de Movilidad del Estado de México. Presente. Soy [nombre] y uso a diario la ruta [ruta] entre [origen] y [destino]. Con fundamento en el artículo 8 de la Constitución, le pido por escrito: 1. El número de autobuses autorizados y en circulación de esa ruta. 2. La ubicación de sus paradas oficiales. 3. El último conteo de pasajeros o, si no existe, la fecha en que se hará. 4. Las acciones previstas para que el transbordo hacia El Insurgente no se pague completo. Le pido que la respuesta se envíe a [correo o domicilio]. Atentamente, [nombre y firma].»',
						'Puedes mandar una copia a tu ayuntamiento y pedir que la firmen tus vecinos.',
					],
					orden: true,
					puntos: [
						[
							'Tu ruta y tu problema',
							'Quién eres, qué ruta usas, entre qué puntos y a qué hora.',
						],
						[
							'Autobuses y paradas',
							'«Pido el número de autobuses en circulación y la ubicación de las paradas oficiales.»',
						],
						[
							'Conteo',
							'«Pido el último conteo de pasajeros o la fecha en que se hará.»',
						],
						[
							'Dónde contestar',
							'Correo o domicilio, nombre, firma y acuse de recibido.',
						],
					],
					pie: 'En la presentación, la carta completa va en las notas.',
					f: ['cpeum'],
				},
				{
					t: 'Preguntas que te van a hacer',
					d: [
						'Si alguien te da otra cifra, pide de dónde salió. Las nuestras están publicadas con sus supuestos.',
					],
					puntos: [
						[
							'¿Quién lo va a pagar?',
							`Los pasajes del piloto cubren ${c.cubreOperar} de la operación. También hay que pagar autobuses y obra. En total pide unos ${n0(c.hueco(S.piloto))} millones de dinero público al año.`,
						],
						[
							'¿Conviene la red completa?',
							`No de golpe. Por cada peso regresan $${n2(S.completa.bc)}. En el piloto, $${n2(S.piloto.bc)}. Ninguna opción recupera todo.`,
						],
						[
							'¿Y los choferes?',
							`${c.empleo} Hace falta acuerdo, capacitación y un fondo de retiro.`,
						],
						[
							'¿Y si a mí me va peor?',
							'Puede pasar. Búscate en el simulador y pide que tu ruta directa se revise antes de quitarla.',
						],
						[
							'¿Es del gobierno?',
							'No. La hizo una persona con ayuda de IA y datos públicos.',
						],
						[
							'¿Es seguro que funcione?',
							'No. Es una simulación. El piloto existe para comprobarla antes de gastar más.',
						],
					],
					f: ['sitio'],
				},
			],
		},
		c.anexos(),
	],
} satisfies Documento as Documento

import {
	A,
	C,
	CHOFERES,
	E,
	H,
	M,
	PILOTO,
	PRIMERA,
	R,
	S,
	n0,
	n1,
	n2,
	pc,
	r2,
	r3,
	TREN,
} from '../cifras'
import { BUS } from '../src/datos'

import * as c from './comunes'
import type { Documento } from './tipos'
const s = S.piloto,
	u = C.unit,
	fp = c.flotaPor(PILOTO),
	f1 = c.flotaPor(PRIMERA),
	ft = Object.entries(C.buses) as ['A18' | 'E12' | 'E9', number][]
const km = (x: number) => '$' + n2(x)
const kwp = A.gwh
export default {
	archivo: 'matla-iniciativa-privada',
	publico: 'Iniciativa privada',
	titulo: 'Matla para empresas',
	bajada:
		'Una propuesta para operar, financiar y equipar una red de autobuses en el Valle de Toluca',
	s: [
		{
			t: 'Lo esencial',
			r: 'Qué se propone y qué falta',
			l: [
				{
					t: 'Un servicio que se paga por kilómetro',
					frase:
						'La red carga con la demanda. La empresa responde por el servicio.',
					d: [
						'Este documento describe una propuesta ciudadana con supuestos propios. No es una convocatoria, no ofrece rendimientos y no es una recomendación de inversión. Hoy no existe una licitación, un contrato ni un compromiso de gobierno.',
						'Cada empresa debe hacer su propio estudio con asesoría legal, fiscal y financiera.',
					],
					cifras: [
						[n0(s.lineas), 'líneas en el piloto'],
						[n0(s.flota), 'autobuses eléctricos'],
						[n1(s.km) + ' M', 'de kilómetros al año'],
						[`$${n0(s.inversion)} M`, 'de inversión estimada'],
					],
					puntos: [
						[
							'De qué depende el pago',
							`De un presupuesto público de varios años que hoy no existe. En el piloto, los pasajes cubren ${c.cubreOperar} de la operación.`,
						],
						[
							'Lo que falta para que exista',
							'Aforo en campo, un solo pago en las rutas de hoy, convenio entre gobiernos y acuerdo con operadores.',
						],
					],
					f: ['sitio'],
				},
				{
					t: 'El tamaño del mercado',
					frase:
						'La gente ya paga por moverse. El problema es cómo se reparte ese dinero.',
					d: [
						`En un martes se hacen ${n0(M.viajes)} viajes en autobús en el Valle, según la simulación. Los pasajeros gastarían unos ${r3(A.gasto_hoy)} millones de pesos al año con la tarifa mínima. Con una tarifa única de $${C.tarifa} la red recibiría ${n0(C.ingreso)} millones. Operarla cuesta ${n0(C.opex_total)}, sin contar autobuses ni obra.`,
						'El Censo cuenta solo trabajo y escuela. Sumamos 40 % de viajes por otros motivos, que es un supuesto.',
					],
					cifras: [
						[r3(M.viajes), 'viajes en un martes'],
						[`$${r3(A.gasto_hoy)} M`, 'gastan los pasajeros al año'],
						[
							`$${r3(C.ingreso)} M`,
							`de ingreso anual con tarifa de $${C.tarifa}`,
						],
						[n0(C.km_anual / 1e6) + ' M', 'de kilómetros al año, red completa'],
					],
					puntos: [
						[
							'Demanda que ya existe',
							`${n0(R.censo.TRAB.modo.publico)} personas van al trabajo en transporte público en los 16 municipios.`,
						],
						[
							'Demanda que puede fallar',
							'Los pasajeros por línea son un cálculo. El piloto sirve para comprobarlos.',
						],
					],
					f: ['censo', 'sitio'],
				},
				c.mapaMatla,
				c.mejora,
				c.ventaja,
			],
		},
		{
			t: 'El modelo de negocio',
			r: 'Cómo se contrata y cómo se paga',
			l: [
				{
					t: 'Cómo se mueve el dinero',
					frase: 'Ningún operador toca el efectivo.',
					d: [
						'El orden de pagos se fija en el contrato del fideicomiso. Proponemos pagar primero la operación, después la cuota de autobuses y al final los fondos de reserva.',
					],
					orden: true,
					puntos: [
						[
							'El pasajero paga',
							`Con tarjeta, teléfono o efectivo en recarga. $${C.tarifa} por viaje, con transbordos durante 90 minutos.`,
						],
						[
							'El fideicomiso recibe',
							'Todo el ingreso entra a una sola cuenta con reportes públicos.',
						],
						[
							'El centro de control mide',
							'Kilómetros cumplidos, puntualidad, limpieza y fallas de cada empresa.',
						],
						[
							'La empresa cobra',
							'Tarifa por kilómetro, más bono o descuento por calidad.',
						],
						[
							'El fondo de reserva cubre',
							'Las semanas de poca demanda, para que el pago no dependa del día.',
						],
						[
							'El presupuesto completa',
							`Lo que los pasajes no cubren. En el piloto, unos ${n0(c.hueco(s))} millones al año.`,
						],
					],
				},
				{
					t: 'Seis paquetes para competir',
					frase: 'Separarlos permite que entren empresas de distinto tamaño.',
					d: [
						'Separar flota y operación evita que cambiar de operador obligue a cambiar autobuses. También abre la puerta a los transportistas actuales, que conocen la calle pero no tienen crédito para una flota eléctrica.',
					],
					vis: {
						k: 'tabla',
						cab: ['Paquete', 'Qué incluye', 'Cómo se paga'],
						w: [2.8, 5.4, 3.9],
						filas: [
							[
								'Operación',
								'Choferes, servicio y limpieza',
								'Por kilómetro cumplido',
							],
							[
								'Flota',
								'Autobuses, garantía y refacciones',
								'Cuota por unidad disponible',
							],
							[
								'Patios y carga',
								'Terreno, cargadores y potencia',
								'Cuota fija y energía medida',
							],
							[
								'Carriles y paradas',
								'Obra y conservación',
								'Obra pública por avance',
							],
							[
								'Cobro y control',
								'Tarjeta, validadores, GPS y app',
								'Cuota por equipo y nivel de servicio',
							],
							[
								'Espacios comerciales',
								'Publicidad y locales',
								'Renta o porcentaje al fideicomiso',
							],
						],
					},
				},
				{
					t: 'Lo que diría el contrato',
					frase: 'Términos para discutir, no un contrato.',
					d: [
						'Los plazos y porcentajes son una propuesta de partida. La versión final sale de la licitación.',
					],
					vis: {
						k: 'tabla',
						cab: ['Tema', 'Propuesta'],
						w: [3.2, 8.9],
						filas: [
							[
								'Plazo',
								`Operación, 8 a 10 años. Flota, ${E.supuestos.vida} años, igual que la vida útil usada en la cuenta`,
							],
							[
								'Pago',
								'Kilómetro programado y cumplido; el kilómetro extra necesita autorización',
							],
							[
								'Kilómetros mínimos',
								'Un piso anual garantizado, para poder pedir crédito',
							],
							[
								'Ajuste de precio',
								'Fórmula pública con salario, energía, inflación y tipo de cambio',
							],
							[
								'Calidad',
								'Bono o descuento por puntualidad, limpieza, fallas y quejas',
							],
							[
								'Salida anticipada',
								'Valor de recompra de autobuses definido desde el inicio',
							],
							[
								'Socios locales',
								'Participación reservada para concesionarios de las rutas que cambian',
							],
						],
					},
				},
				{
					t: 'Quién carga cada riesgo',
					frase: 'Cada riesgo va con quien puede controlarlo.',
					d: [
						'Pasar la demanda al operador encarece la oferta y revive la pelea por el pasaje. Por eso queda en la red, con el fondo de reserva y el presupuesto detrás.',
					],
					vis: {
						k: 'tabla',
						cab: ['Riesgo', 'Gobierno o red', 'Empresa'],
						w: [4.5, 3.8, 3.8],
						filas: [
							['Cuánta gente sube', 'Sí', ''],
							['Tarifa al público', 'Sí', ''],
							['Permisos, terrenos y bloqueos', 'Sí', ''],
							['Costo y plazo de la obra', 'Comparte', 'Comparte'],
							[
								'Precio de la energía',
								'Se ajusta por fórmula',
								'Consumo por km',
							],
							['Disponibilidad de autobuses', '', 'Sí, quien da la flota'],
							['Puntualidad y trato', '', 'Sí, quien opera'],
							['Choques y seguros', '', 'Sí, quien opera'],
						],
					},
				},
				{
					t: 'Lo que la empresa no gana',
					frase: 'Conviene saberlo antes de entrar.',
					d: [
						'Las cifras de este documento son costos sin utilidad. La utilidad tendría que aparecer en la oferta de cada empresa y subiría el dinero público necesario.',
					],
					puntos: [
						[
							'No gana por llenar',
							'Un autobús lleno y uno vacío pagan el mismo kilómetro. El bono es por calidad.',
						],
						[
							'No maneja el efectivo',
							'Los pasajes entran al fideicomiso. No hay ingreso diario en la unidad.',
						],
						[
							'No elige la ruta',
							'El organismo define recorrido, horario y número de salidas.',
						],
						[
							'No fija la tarifa',
							'La decide la autoridad. El pago por kilómetro no cambia con ella.',
						],
						[
							'No recibe exclusividad',
							'El contrato vence, se vuelve a licitar y se puede perder por mal servicio.',
						],
						[
							'No tiene rendimiento asegurado',
							'Ni este documento ni la simulación prometen una ganancia.',
						],
					],
				},
			],
		},
		{
			t: 'La cuenta del piloto',
			r: 'Costos, ingreso y qué pasa si falla',
			l: [
				c.lineasPiloto,
				{
					t: 'Lo que cuesta cada kilómetro',
					frase: `Operar cuesta ${km(s.operar / s.km)} por kilómetro. Con los autobuses, ${km((s.operar + c.anual(s.buses)) / s.km)}.`,
					d: [
						`El piloto recorre ${n1(s.km)} millones de kilómetros al año. Operarlo cuesta ${n0(s.operar)} millones y la cuota de autobuses, ${n0(c.anual(s.buses))}, a ${E.supuestos.vida} años y ${pc(E.supuestos.tasa)}. Los pasajes dejan ${km(s.ingreso / s.km)} por kilómetro.`,
						'No incluye utilidad, seguros, impuestos, garantías ni recuperación de baterías. Son renglones que cada oferta debe agregar.',
					],
					vis: {
						k: 'barras',
						titulo: 'Pesos por kilómetro, piloto',
						dec: 2,
						filas: [
							['Ingreso por pasajes', s.ingreso / s.km],
							['Operación', s.operar / s.km],
							['Cuota de autobuses', c.anual(s.buses) / s.km],
							['Operación y autobuses', (s.operar + c.anual(s.buses)) / s.km],
						],
					},
					f: ['sitio'],
				},
				{
					t: 'Si sube menos gente',
					frase:
						c.demandaMinima > 1
							? `Ni con todos los pasajeros simulados alcanza para operar: harían falta ${pc(c.demandaMinima)}.`
							: `Con menos de ${pc(c.demandaMinima)} de los pasajeros ya no alcanza ni para operar.`,
					d: [
						`La cuota de los autobuses no se cubre en ningún caso. Con toda la demanda simulada faltan ${n0(c.FALTA)} millones al año, y ${n0(c.hueco(s))} si se suma la obra. Ese faltante lo cubre el presupuesto público; si no está firmado, no hay con qué pagar el contrato.`,
					],
					vis: {
						k: 'tabla',
						cab: [
							'Pasajeros frente a lo simulado',
							'Ingreso, M',
							'Después de operar, M',
							'Cubre de la cuota de autobuses',
						],
						w: [3.8, 2.3, 2.9, 3.1],
						filas: [0.5, 0.6, 0.8, 1, 1.2].map((d) => {
							const x = c.piloto(d)
							return [
								pc(d),
								n0(x.ing),
								n0(x.sobra).replace('-', '− '),
								x.sobra > 0 ? pc(x.cubre) : 'Nada',
							]
						}),
					},
					pie: 'Millones de pesos al año. Mismo servicio en todos los casos.',
					f: ['sitio'],
				},
				c.curva,
				c.sensibilidad,
				c.compuertas,
			],
		},
		{
			t: 'Los paquetes, a detalle',
			r: 'Flota, patios, energía, tecnología, obra y espacios',
			l: [
				c.flota,
				{
					t: 'Flota por etapa',
					frase:
						'Las compras se escalonan. No se compra ningún autobús sin acuerdo firmado con los operadores.',
					d: [
						`Los autobuses y cargadores suman ${n0(s.buses)} millones en el piloto, ${n0(S.primera.buses)} en la primera etapa y ${n0(S.completa.buses)} en la red completa. Las etapas son acumuladas: cada una incluye la anterior. Las unidades ya traen la reserva de ${pc(u.reserva)}.`,
						`Los autobuses de gas o Euro VI bajan la inversión de la primera etapa a ${n0(S.primera_mixta.inversion)} millones, con más gasto de combustible.`,
					],
					vis: {
						k: 'tabla',
						cab: ['Modelo', 'Piloto', 'Primera etapa', 'Red completa'],
						w: [4.6, 2.3, 2.6, 2.6],
						filas: [
							...ft.map(([v, n], i) => [
								`${BUS[v].nombre}, ${BUS[v].largo} m`,
								n0(fp[i][1]),
								n0(f1[i][1]),
								n0(n),
							]),
							['Total', n0(s.flota), n0(S.primera.flota), n0(S.completa.flota)],
							[
								'Autobuses y cargadores, M',
								'$' + n0(s.buses),
								'$' + n0(S.primera.buses),
								'$' + n0(S.completa.buses),
							],
						],
					},
					pie: c.primeraLenta,
					f: ['sitio'],
				},
				{
					t: 'Patios y energía',
					frase: `La red completa usaría unos ${n0(kwp)} GWh al año.`,
					d: [
						`La energía de toda la red cuesta ${n0(C.opex.energia)} millones al año, a $${n2(u.energia)} por kWh. Los patios y cargadores suman ${n0(C.capex.patios)} millones, a $${u.cargador_patio} millones por autobús.`,
						'No tenemos ubicación de patios, capacidad de la red eléctrica ni cotización de subestaciones. El estudio con CFE es de lo primero que hay que hacer, porque puede tardar más que los autobuses.',
					],
					cifras: [
						[n0(kwp) + ' GWh', 'al año, red completa'],
						[`$${n0(C.opex.energia)} M`, 'de electricidad al año'],
						[`$${n0(C.capex.patios)} M`, 'en patios y cargadores'],
					],
					puntos: [
						[
							'Carga nocturna',
							'La mayoría carga cuando la electricidad es más barata y el autobús está parado.',
						],
						[
							'Paneles y baterías',
							'Techos solares y respaldo en patio pueden bajar el pico. No están en la cuenta.',
						],
						[
							'Segundo uso',
							'Las baterías que ya no sirven en la calle pueden servir de respaldo en el patio.',
						],
						[
							'Por comprobar',
							'Potencia disponible, tarifa contratada y consumo en frío y en pendiente.',
						],
					],
					f: ['sitio'],
				},
				{
					t: 'Cobro, control y app',
					frase: `Presupuesto de ${n0(C.capex.control)} millones para la red completa.`,
					d: [
						'La tecnología debe entregar datos en formatos abiertos (GTFS y GTFS en tiempo real). La red es dueña de los datos, no el proveedor. Así se puede cambiar de empresa sin empezar de cero.',
						'Hay un prototipo de la app en transportedetoluca.cesargdm.com/app/.',
					],
					puntos: [
						[
							'Validadores',
							'Tarjeta sin contacto, tarjeta bancaria y teléfono, en estación y a bordo.',
						],
						[
							'Centro de control',
							'Posición de cada autobús, intervalos y avisos al chofer.',
						],
						[
							'Tarjeta compatible',
							'Debe convivir con el tren, que usa la tarjeta de la Ciudad de México, y con el Mexibús.',
						],
						[
							'Privacidad',
							'Datos mínimos, guardados poco tiempo y publicados sin identificar personas.',
						],
					],
				},
				{
					t: 'Obra: carriles y paradas',
					frase: `De ${n0(s.corredor)} km de carril en el piloto a ${n0(C.corredor_km)} en la red completa.`,
					d: [
						`El piloto necesita ${n0(s.obra)} millones de obra con carril ligero. En la red completa, los carriles tipo Mexibús costarían ${n0(C.capex.corredores)} millones, a $${u.brt_km} millones por kilómetro.`,
						`El carril tipo Mexibús ya incluye sus estaciones. En el ligero, de $${E.supuestos.ligero} millones por kilómetro, se suman aparte. Ese precio parte del trolebús de Eje Central, que costó unos 10. Las paradas locales de toda la red suman ${n0(C.capex.paradas)} millones.`,
					],
					vis: {
						k: 'tabla',
						cab: ['', 'Piloto', 'Primera etapa', 'Red completa'],
						w: [4.6, 2.3, 2.6, 2.6],
						filas: [
							[
								'Carril',
								n0(s.corredor) + ' km',
								n0(S.primera.corredor) + ' km',
								n0(S.completa.corredor) + ' km',
							],
							[
								'Tipo de carril en la cuenta',
								'Ligero',
								'Ligero',
								'Tipo Mexibús',
							],
							[
								'Obra, millones de pesos',
								n0(s.obra),
								n0(S.primera.obra),
								n0(S.completa.obra),
							],
							[
								'Dinero público al año, M',
								n0(c.hueco(s)),
								n0(c.hueco(S.primera)),
								n0(c.hueco(S.completa)),
							],
						],
					},
					pie: 'Obra incluye carril, estaciones, paradas, control y proyecto.',
					f: ['sitio', 'l6'],
				},
				c.plantas[0],
				...c.renders.slice(0, 2),
				{
					t: 'Publicidad y locales',
					frase: 'Son ingresos posibles. No los contamos en ninguna cifra.',
					d: [
						'No estimamos un monto porque no hay aforo por estación. Con el conteo se puede calcular el número de personas que pasa frente a cada espacio.',
					],
					puntos: [
						[
							'Estaciones troncales',
							'Espacios en andén y pantallas con información del servicio primero.',
						],
						[
							'Terminales y tren',
							`Toluca Centro concentra ${TREN.est[1].lineas.length} líneas. Su terminal no está diseñada ni presupuestada.`,
						],
						[
							'Autobuses',
							'Interior y parte trasera, sin tapar ventanas, color ni número de línea.',
						],
						[
							'Reglas',
							'Sin alcohol, tabaco, apuestas ni publicidad electoral. El ingreso va al fideicomiso.',
						],
					],
				},
			],
		},
		{
			t: 'Operadores y conexiones',
			r: 'Transportistas actuales, tren y Mexibús',
			l: [
				{
					t: 'Si ya tienes una ruta',
					frase: 'El plan necesita tu experiencia y tus choferes.',
					d: [
						`La red completa pide unos ${r2(CHOFERES)} choferes de tiempo completo y ${r2(M.en_ruta_max)} autobuses en la calle. Los operadores reportan 2,400 hoy; nosotros estimamos entre ${r2(A.buses_hoy)} y ${r2(H.en_ruta_max)}. ${c.empleo} La cifra de choferes supone turnos partidos.`,
						`${c.indemniza} Podría recaer en quien gane el contrato.`,
					],
					orden: true,
					puntos: [
						[
							'Asociarse por zona',
							'Varias rutas forman una empresa con contabilidad y nómina.',
						],
						[
							'Cambiar la concesión',
							'El Estado puede sustituir las individuales por una sola de corredor, con preferencia para quien ya opera. No se pueden vender ni transferir.',
						],
						[
							'Usar flota rentada',
							'La empresa no compra autobuses eléctricos; recibe unidades listas.',
						],
						[
							'Cobrar por kilómetro',
							'Ingreso predecible, sin cuenta diaria ni pelea por el pasaje.',
						],
					],
					f: ['gtfs', 'edomex', 'flota'],
				},
				c.tren,
				c.lineaSeis,
			],
		},
		{
			t: 'Riesgos y pasos',
			r: 'Qué puede salir mal y cómo participar',
			l: [
				{
					t: 'Riesgos que una empresa debe revisar',
					d: [
						'La lista no es completa. Sirve para preparar las preguntas de una consulta al mercado.',
					],
					vis: {
						k: 'tabla',
						cab: ['Riesgo', 'Por qué importa', 'Qué pedir'],
						w: [3.1, 4.7, 4.3],
						filas: [
							[
								'Pago público',
								'Los pasajes no pagan autobuses ni obra',
								'Fideicomiso, reserva y autorización multianual',
							],
							[
								'Bloqueos',
								'Sin acuerdo no hay calle',
								'Convenio firmado antes de la oferta',
							],
							[
								'Demanda',
								'Es un cálculo, no un aforo',
								'Kilómetros mínimos garantizados',
							],
							[
								'Indemnizaciones',
								'La ley puede cargarlas al nuevo operador',
								'Monto y pagador definidos en las bases',
							],
							[
								'Electricidad',
								'La potencia puede llegar tarde',
								'Dictamen de CFE antes de comprar',
							],
							[
								'Tipo de cambio',
								'Autobuses y baterías se cotizan en dólares',
								'Fórmula de ajuste',
							],
							[
								'Tecnología',
								'La batería pierde capacidad',
								'Garantía por energía útil',
							],
						],
					},
				},
				c.calendario,
				{
					t: 'Cómo participar',
					frase: 'Hoy no hay nada que firmar. Hay cosas útiles por hacer.',
					d: [
						'Cuando exista una licitación, la única información válida será la que publique la autoridad. Nadie puede ofrecer lugares ni contratos a nombre de Matla.',
					],
					orden: true,
					puntos: [
						[
							'Revisar la cuenta',
							'Los supuestos están publicados. Señala el que no coincida con tu experiencia.',
						],
						[
							'Compartir datos',
							'Aforos, costos por kilómetro y tiempos reales, aunque sea en forma agregada.',
						],
						[
							'Prestar una unidad',
							'Una prueba de pocas semanas mide consumo, frenado y autonomía en el Valle.',
						],
						[
							'Pedir una consulta pública',
							'Que la autoridad pregunte al mercado antes de escribir las bases.',
						],
					],
					f: ['sitio'],
				},
				{
					t: 'Preguntas antes de invertir',
					d: [
						'Son las preguntas que haría un comité de inversión. Hoy la mayoría no tiene respuesta, y por eso el primer paso es el conteo y no la compra.',
					],
					puntos: [
						[
							'¿Quién firma?',
							'Debe existir un organismo con facultades y presupuesto propio.',
						],
						[
							'¿Qué respalda el pago?',
							'Los pasajes ayudan a operar. Para lo demás, una partida multianual que hoy no existe.',
						],
						[
							'¿Qué pasa si cambia el gobierno?',
							'Causas de salida y valor de recompra escritos en el contrato.',
						],
						[
							'¿Dónde están los patios?',
							'Terreno, uso de suelo y potencia confirmados.',
						],
						[
							'¿Quién responde por la obra tardía?',
							'La cuota de flota no debe correr sin carril o sin patio.',
						],
						[
							'¿Quién tiene los datos?',
							'La red. La empresa recibe los que necesita para operar.',
						],
					],
				},
			],
		},
		c.anexos([c.inversion, c.operacion, c.escenarios, c.equidad]),
	],
} satisfies Documento as Documento

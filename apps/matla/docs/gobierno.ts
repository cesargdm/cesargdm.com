import {
	A,
	C,
	CHOFERES,
	E,
	H,
	L,
	Lh,
	M,
	P,
	Q,
	R,
	S,
	TREN,
	n0,
	n1,
	n2,
	pc,
	pc1,
	r2,
	r3,
} from '../cifras'

import * as c from './comunes'
import type { Documento } from './tipos'
const T = R.censo.TRAB,
	X = R.censo.ESC,
	pub = T.modo.publico + X.modo.publico
const mas60 = T.publico_tiempos['4'] + T.publico_tiempos['5']
export default {
	archivo: 'matla-gobierno',
	publico: 'Gobierno',
	titulo: 'Matla para gobierno',
	bajada:
		'Una red de autobuses para el Valle de Toluca: diagnóstico, costos, plan por etapas y riesgos',
	s: [
		{
			t: 'Lo esencial',
			r: 'La decisión y sus cifras',
			l: [
				{
					t: 'Tres decisiones para empezar',
					frase: 'Ninguna obliga a construir la red completa.',
					d: [
						`Este documento no pide aprobar ${n0(C.capex_total)} millones. Pide contar bien, unir el pago, probar en pequeño y publicar las metas antes de gastar.`,
						`Con nuestros supuestos, Matla es más barata para el pasajero, pero no se paga sola. El viaje solo es más rápido entre semana, por menos de un minuto, y en la primera etapa tarda más que hoy. La decisión es si vale la pena como servicio público.`,
					],
					orden: true,
					puntos: [
						[
							'Pagar el conteo',
							'Seis meses de aforo de pasajeros, autobuses y paradas en los 16 municipios. Sirve aunque Matla no se haga.',
						],
						[
							'Unir el pago y preparar el piloto',
							`Un solo pasaje en las rutas de hoy. Después, ${S.piloto.lineas} líneas, ${n0(S.piloto.flota)} autobuses y ${n0(S.piloto.corredor)} km de carril ligero, con metas públicas.`,
						],
						[
							'Crear quién decida',
							'Un organismo del Estado y los municipios que defina líneas, tarifa y calidad, y un fideicomiso que cobre.',
						],
					],
				},
				{
					t: 'El proyecto en ocho cifras',
					d: [
						'Todas vienen de la simulación de un martes o de la cuenta económica. Los supuestos completos están en los anexos.',
						`Ninguna etapa recupera todo su costo con lo que medimos. El piloto pediría unos ${n0(c.hueco(S.piloto))} millones de dinero público al año y la primera etapa, ${n0(c.hueco(S.primera))}.`,
					],
					cifras: [
						[n0(M.viajes), 'viajes en un martes'],
						[n0(M.en_ruta_max), 'autobuses en la calle, hora pico'],
						[`$${n2(C.hoy_gasto)} → $${C.tarifa}`, 'gasto por viaje'],
						[
							`${n1(c.pico.hoy)} → ${n1(c.pico.matla)}`,
							'minutos por viaje, hora pico',
						],
						[pesosM(S.piloto.inversion), 'cuesta el piloto'],
						[`$${n2(S.piloto.bc)}`, 'regresa el piloto por peso'],
						[`$${n2(S.primera.bc)}`, 'regresa la primera etapa por peso'],
						[`$${n2(S.completa.bc)}`, 'regresa la red completa por peso'],
					],
					pie: `${c.primeraLenta} Los minutos cuentan a quien hace todo el viaje a pie.`,
					f: ['sitio'],
				},
			],
		},
		{
			t: 'Diagnóstico',
			r: 'Qué falla hoy y qué no se sabe',
			l: [
				{
					t: 'Medio millón depende del camión',
					frase: `${n0(pub)} personas usan transporte público para ir a trabajar o estudiar.`,
					d: [
						`Son ${n0(T.modo.publico)} trabajadores y ${n0(X.modo.publico)} estudiantes de los 16 municipios. Entre quienes trabajan, el transporte público es el modo más usado: lo toma ${pc(T.modo.publico / T.personas)}, contra ${pc(T.modo.auto / T.personas)} que va en auto.`,
					],
					vis: {
						k: 'barras',
						titulo: 'Cómo va la gente al trabajo, personas',
						filas: (
							[
								['Transporte público', 'publico'],
								['Automóvil', 'auto'],
								['A pie', 'pie'],
								['Bicicleta', 'bici'],
								['Taxi', 'taxi'],
								['Transporte de la empresa', 'personal'],
								['Motocicleta', 'moto'],
							] as const
						).map(([n, k]) => [n, T.modo[k]]),
					},
					f: ['censo'],
				},
				{
					t: 'También es el modo más lento',
					frase: `Quien va al trabajo en camión tarda ${n1(T.min.publico)} minutos; en auto, ${n1(T.min.auto)}.`,
					d: [
						`${pc(mas60)} de quienes van al trabajo en transporte público tardan más de una hora en cada viaje.`,
						'IMCO calcula que un usuario de transporte público de la zona pierde 182 horas al año en el tráfico, con un valor de $7,956.',
					],
					vis: {
						k: 'barras',
						titulo: 'Minutos al trabajo, por modo',
						dec: 1,
						filas: (
							[
								['Transporte público', 'publico'],
								['Transporte de la empresa', 'personal'],
								['Automóvil', 'auto'],
								['Taxi', 'taxi'],
								['Motocicleta', 'moto'],
								['Bicicleta', 'bici'],
								['A pie', 'pie'],
							] as const
						).map(([n, k]) => [n, T.min[k]]),
					},
					f: ['censo', 'imco'],
				},
				c.mapaHoy,
				{
					t: 'Se paga cada vez que se sube',
					frase: 'No hay transbordo gratis, así que vivir lejos sale más caro.',
					d: [
						`Un viaje usa en promedio ${n2(C.hoy_ascensos)} camiones. Con la tarifa mínima de $14 por ascenso, son $${n2(C.hoy_gasto)} por viaje. En todo el Valle los pasajeros gastarían unos ${r3(A.gasto_hoy)} millones de pesos al año. Es un cálculo nuestro, no un dato contable.`,
					],
					cifras: [
						[n2(C.hoy_ascensos), 'camiones por viaje'],
						[`$${n2(C.hoy_gasto)}`, 'gasto promedio por viaje'],
						[pesosM(A.gasto_hoy), 'gastan los pasajeros al año'],
						[pesosM(C.opex_total), 'costaría operar Matla al año'],
					],
					puntos: [
						[
							'Por qué se enciman',
							'El operador cobra por pasajero, no por servicio. Le conviene correr en la avenida llena y dejar la orilla.',
						],
						[
							'Qué cambia con Matla',
							'El pasaje se paga una vez y vale 90 minutos. Al operador se le paga por kilómetro cumplido.',
						],
					],
					f: ['sitio'],
				},
				{
					t: 'El costo que no se ve en el pasaje',
					frase: 'Tiempo, aire y miedo también cuentan.',
					d: [
						`Calculamos que la red quema unos ${n0(A.litros)} millones de litros de diésel al año; con los 2,400 autobuses que dicen los operadores serían ${n0((A.litros * 2400) / A.buses_hoy)}. No atribuimos los días de mala calidad del aire solo a los camiones: también influyen la industria, los autos y las quemas.`,
					],
					cifras: [
						['182 horas', 'pierde al año en el tráfico cada usuario'],
						['5,684 M', 'de pesos cuesta el tráfico al año en Toluca'],
						['120 días', 'con PM2.5 fuera de norma, enero a abril de 2026'],
						[
							'62.4 %',
							'se siente insegura en el transporte público, dato nacional',
						],
					],
					puntos: [
						[
							'Seguridad',
							'Las paradas fijas, con luz y cámaras, permiten vigilar puntos conocidos en vez de cualquier esquina.',
						],
						[
							'Salud',
							'No incluimos el beneficio de respirar menos humo ni el de evitar choques. Haría falta un estudio aparte.',
						],
					],
					f: ['imco', 'pm', 'ensu'],
				},
				{
					t: 'Las cuentas de camiones no coinciden',
					frase: 'Esta es la primera falla que hay que corregir.',
					d: [
						'Sin estos datos, cualquier proyecto, incluido este, parte de estimaciones. El Valle ya tiene un estudio de campo del Centro Mario Molina, con 2,108 encuestas, pero es de 2014.',
					],
					puntos: [
						[
							'No hay conteo público',
							`Los operadores reportan 2,400 en el Valle y el plan municipal, unos 4,000 en Toluca. Nosotros estimamos entre ${r2(A.buses_hoy)} y ${r2(H.en_ruta_max)}.`,
						],
						[
							'No hay paradas reales',
							'El archivo oficial trae recorridos. Las paradas no corresponden a lugares verificados.',
						],
						[
							'No hay horarios',
							'El archivo oficial declara 5 minutos entre camiones en las 622 rutas. No parece medido.',
						],
						[
							'No hay aforo abierto',
							'La demanda por ruta la conoce cada empresa y no se publica.',
						],
					],
					f: ['gtfs', 'flota', 'pdm', 'cmm'],
				},
			],
		},
		{
			t: 'La red propuesta',
			r: 'Líneas, calles, paradas y autobuses',
			l: [
				c.mapaMatla,
				c.troncales,
				c.flota,
				c.calle,
				c.plantas[0],
				c.plantas[1],
				c.paradasAuditoria,
				c.ciudades,
				...c.renders,
				{
					t: 'Que cualquiera pueda subir',
					d: [
						'Son requisitos de diseño para la licitación, no extras. Estudiantes, personas mayores y personas con discapacidad pagan medio pasaje.',
					],
					puntos: [
						[
							'Silla de ruedas y carriola',
							'Andén al nivel del piso en estaciones y rampa plegable en autobuses locales. Dos lugares reservados por unidad.',
						],
						[
							'Personas ciegas o con baja visión',
							'Guía táctil, anuncios de voz dentro y fuera, y letras de al menos 5 cm en los postes.',
						],
						[
							'Mujeres y niñas',
							'Paradas iluminadas y a la vista, cámaras, y descenso entre paradas por la noche.',
						],
						[
							'Personas mayores',
							'Bancas con respaldo, menos escalones y un descuento que no pide trámite cada año.',
						],
					],
					f: ['norma', 'ley'],
				},
			],
		},
		{
			t: 'Resultados',
			r: 'Qué mejora, qué empeora y con qué se conecta',
			l: [
				c.mejora,
				c.empeora,
				c.equidad,
				c.ventaja,
				c.semana,
				c.tren,
				{
					t: 'Cómo se coordinan tren y autobús',
					frase: 'Son acuerdos de operación. Casi ninguno necesita obra.',
					d: [
						'Las rutas alimentadoras del tren siguen en estudio del Estado. Matla ofrece una base para completarlo, sobre todo en Zinacantepec, que hoy tiene pocas rutas.',
						'No calculamos cuánto costaría el descuento por transbordo entre tren y autobús.',
					],
					puntos: [
						[
							'Expreso y local',
							`M3 sigue el eje del tren y pasa junto a las cuatro estaciones, con paradas cada ${n0(P.M.ahora)} metros.`,
						],
						[
							'Una tarjeta',
							'El tren se paga con la tarjeta de la Ciudad de México. La misma debe abrir el autobús.',
						],
						[
							'Transbordo con descuento',
							'Quien paga $15 a $20 de tren no debe pagar otro pasaje completo.',
						],
						[
							'Última salida',
							'Entre semana el tren cierra a las 22:30. El último autobús sale después.',
						],
						[
							'Menos autos',
							'Los estacionamientos se llenan antes de las 9. En Toluca Centro no hay.',
						],
						[
							'Primeros ajustes',
							'Dar una segunda línea a Zinacantepec y diseñar la terminal de Toluca Centro.',
						],
					],
					f: ['trentar', 'trenhor', 'estac', 'alim'],
				},
				c.lineaSeis,
			],
		},
		{
			t: 'El caso económico',
			r: 'Costos, ahorro y dinero público',
			l: [
				c.inversion,
				c.operacion,
				c.ahorro,
				{
					t: 'A quién le toca el ahorro',
					frase:
						'La mayor parte queda en el bolsillo de los pasajeros, repartida de forma muy desigual.',
					d: [
						`${pc(Q.un_pasaje)} de los viajes usa un solo camión y ahorra $${c.HOY - C.tarifa}. Quien toma dos ahorra $${c.HOY * 2 - C.tarifa}. Lo que el pasajero deja de pagar es ingreso que la red no recibe, y alguien debe cubrirlo.`,
					],
					vis: {
						k: 'tabla',
						cab: ['Quién', 'Qué cambia', 'Al año'],
						w: [3.6, 5.6, 2.9],
						filas: [
							[
								'Pasajeros',
								'Un pasaje por viaje, ya con el medio pasaje',
								`$${r3(A.valle)} M`,
							],
							[
								'Tiempo',
								`${n1(Math.abs(A.horas))} millones de horas ${c.masMenos(-A.horas)}`,
								`${A.tiempo_mdp < 0 ? '−' : ''}$${r3(Math.abs(A.tiempo_mdp))} M`,
							],
							[
								'Aire',
								`${n0(A.litros)} millones de litros de diésel menos`,
								`${r2(A.co2 * 1000)} t de CO₂`,
							],
						],
					},
					pie: `El dato del aire supone ${n0(A.buses_hoy)} autobuses hoy. Con 2,400 serían ${n0((A.litros * 2400) / A.buses_hoy)} millones de litros y ${r2(((A.co2_hoy * 2400) / A.buses_hoy - A.co2_matla) * 1000)} t.`,
					f: ['sitio', 'elec'],
				},
				c.curva,
				c.escenarios,
				c.sensibilidad,
			],
		},
		{
			t: 'Plan y dinero',
			r: 'Etapas, metas públicas y financiamiento',
			l: [
				c.calendario,
				c.lineasPiloto,
				c.compuertas,
				{
					t: 'Dinero público para el piloto',
					frase: `Unos ${n0(c.hueco(S.piloto))} millones al año. Los pasajes cubren ${c.cubreOperar} de la operación.`,
					d: [
						`Los pasajes del piloto dejan ${n0(S.piloto.ingreso)} millones al año. Operar cuesta ${n0(S.piloto.operar)}. ${c.piloto(1).sobra > 0 ? `Los ${n0(c.piloto(1).sobra)} que sobran cubren ${pc(c.piloto(1).cubre)} de la cuota anual de los autobuses.` : `Faltan ${n0(-c.piloto(1).sobra)} aun antes de pagar los autobuses.`}`,
						'La cuenta no incluye utilidad del operador, seguros, impuestos, indemnizaciones ni sobrecostos. Todos subirían el dinero público.',
					],
					vis: {
						k: 'tabla',
						cab: ['Millones de pesos', 'Inversión', 'Cada año'],
						w: [7.1, 2.5, 2.5],
						filas: [
							['Operación', '', n0(S.piloto.operar)],
							[
								`Autobuses y cargadores, a ${E.supuestos.vida} años`,
								n0(S.piloto.buses),
								n0(c.anual(S.piloto.buses)),
							],
							[
								`Carril, estaciones y control, a ${E.supuestos.obra} años`,
								n0(S.piloto.obra),
								n0(
									S.piloto.costo_anual -
										S.piloto.operar -
										c.anual(S.piloto.buses),
								),
							],
							['Pasajes', '', '− ' + n0(S.piloto.ingreso)],
							['Dinero público', '', n0(c.hueco(S.piloto))],
						],
					},
					pie: `Estimación propia, a una tasa de ${pc(E.supuestos.tasa)}, con toda la demanda que da la simulación.`,
					f: ['sitio'],
				},
				{
					t: 'De dónde puede salir',
					d: [
						'Cada fuente tiene reglas propias. Los porcentajes y requisitos deben confirmarse con cada institución antes de presupuestar.',
						'El apoyo federal exige un análisis de costo y beneficio registrado ante Hacienda. Las cifras de este documento orientan, pero no lo sustituyen.',
					],
					puntos: [
						[
							'Fondo Nacional de Infraestructura',
							'Su programa de transporte masivo puede aportar hasta la mitad de la obra a proyectos con estudios completos.',
						],
						[
							'Renta de autobuses',
							'Una empresa compra unidades y cargadores, y cobra por unidad disponible. Se evita el pago inicial.',
						],
						[
							'Presupuesto estatal y municipal',
							'Obra, banquetas y el subsidio anual. Debe quedar como compromiso multianual.',
						],
						[
							'Crédito verde',
							'Bancos de desarrollo prestan para flota eléctrica. Pide un flujo de pago garantizado.',
						],
						[
							'Operadores actuales',
							'Entran como socios en una concesión única por corredor y cobran por kilómetro.',
						],
						[
							'Ingresos extra',
							'Publicidad y locales en estaciones. No los contamos en ninguna cifra.',
						],
					],
				},
			],
		},
		{
			t: 'Quién hace qué',
			r: 'Leyes, operadores, empleo e indicadores',
			l: [
				{
					t: 'Quién decide y quién cobra',
					frase:
						'Hoy la calle es municipal y la concesión, estatal. Nadie ve la red completa.',
					d: [
						'El organismo puede empezar como convenio de coordinación y convertirse en organismo público cuando el piloto lo justifique.',
					],
					vis: {
						k: 'tabla',
						cab: ['Tarea', 'Responsable propuesto', 'Qué evita'],
						w: [3.6, 4.6, 3.9],
						filas: [
							[
								'Líneas, tarifa y calidad',
								'Organismo del Estado y 16 municipios',
								'Rutas que se enciman',
							],
							[
								'Cobro y reparto',
								'Fideicomiso de pasajes',
								'Que alguien maneje el efectivo',
							],
							[
								'Operar autobuses',
								'Empresas con contrato por kilómetro',
								'La pelea por el pasaje',
							],
							[
								'Carriles y banquetas',
								'Municipios, con norma común',
								'Paradas distintas en cada lado',
							],
							[
								'Vigilar metas',
								'Auditor externo y consejo de pasajeros',
								'Cifras a modo',
							],
							['Datos', 'Publicación abierta y diaria', 'Volver a no saber'],
						],
					},
					f: ['cpeum', 'ley'],
				},
				{
					t: 'El marco legal por revisar',
					frase:
						'Lista de trabajo para el área jurídica. No es una opinión legal.',
					d: [
						'Cada punto necesita revisión de un abogado con la versión vigente de la ley. No revisamos los títulos de concesión de las 31 empresas.',
					],
					puntos: [
						[
							'Constitución, artículo 115',
							'Los municipios tienen a su cargo las calles e intervienen en los programas de transporte que tocan su territorio.',
						],
						[
							'Ley General de Movilidad',
							'Pide poner primero a peatones, ciclistas y transporte público, y coordinar las zonas metropolitanas.',
						],
						[
							'Ley de Movilidad del Estado',
							'Sus artículos 79 a 81 permiten cambiar concesiones individuales por una de corredor, con preferencia para quien ya opera. El reglamento, artículo 26, prohíbe transferirlas.',
						],
						[
							'Contratos de largo plazo',
							'Renta de flota y pago por servicio necesitan autorización multianual del Congreso o cabildos, según el caso.',
						],
						[
							'Norma de paradas',
							'NOM-004-SEDATU-2023: distancia, andenes y espacio para caminar.',
						],
						[
							'Datos personales',
							'La tarjeta genera historiales de viaje. Se guarda lo mínimo y se publica sin identificar a nadie.',
						],
					],
					f: ['cpeum', 'ley', 'edomex', 'norma'],
				},
				{
					t: 'Los operadores tienen que caber',
					frase:
						'Son 31 empresas y miles de familias. Sin un acuerdo, la red no arranca.',
					d: [
						'Durante el piloto solo cambian las rutas que se enciman con las diez líneas. No hemos hablado con ninguna empresa.',
						`No se compran autobuses sin acuerdo firmado. ${c.indemniza}`,
					],
					vis: {
						k: 'tabla',
						cab: ['', 'Hoy', 'Con Matla'],
						w: [2.9, 4.6, 4.6],
						filas: [
							[
								'Ingreso',
								'Por cada pasajero que sube',
								'Por kilómetro cumplido y calidad',
							],
							[
								'Riesgo',
								'Lo carga el dueño de la unidad',
								'La demanda la carga la red; el servicio, la empresa',
							],
							[
								'Chofer',
								'Cuenta diaria, jornada larga',
								'Sueldo fijo, seguro social, turno de 8 horas',
							],
							[
								'Unidad',
								'Cada quien compra la suya',
								'Flota común, rentada o en sociedad',
							],
							[
								'Entrada',
								'Concesión individual',
								'Empresa por zona, con socios actuales',
							],
						],
					},
				},
				{
					t: 'El riesgo de empleo es real',
					frase: c.empleo,
					d: [
						`La red completa necesita unos ${r2(CHOFERES)} choferes de tiempo completo, a 2,000 horas pagadas al año, con descansos y cierres de vuelta. La cifra supone turnos partidos. Los operadores reportan 2,400 autobuses hoy; nosotros estimamos entre ${r2(A.buses_hoy)} y ${r2(H.en_ruta_max)}.`,
					],
					cifras: [
						[`2,400 a ${r2(H.en_ruta_max)}`, 'autobuses hoy, según la fuente'],
						[r2(M.en_ruta_max), 'autobuses con Matla'],
						[r2(CHOFERES), 'choferes de tiempo completo'],
					],
					puntos: [
						[
							'Primero, quien ya maneja',
							'Preferencia de contratación para choferes de las rutas que cambian.',
						],
						[
							'Otros puestos',
							'Mantenimiento eléctrico, patios, supervisión, centro de control y atención en estaciones.',
						],
						[
							'Retiro digno',
							'Un fondo para quien esté cerca de jubilarse, pagado antes de quitar la primera ruta. No está en las cuentas.',
						],
						[
							'Por etapas',
							'La red crece en varios años, así que parte del ajuste ocurre con retiros normales.',
						],
					],
					f: ['sitio'],
				},
				{
					t: 'Indicadores para publicar cada mes',
					frase: 'Lo que no se mide se discute sin fin.',
					d: [
						'La línea de partida es la simulación de la red actual. El conteo de los primeros seis meses debe sustituirla.',
					],
					vis: {
						k: 'tabla',
						cab: ['Indicador', 'Hoy, estimado', 'Red completa'],
						w: [6.1, 3, 3],
						filas: [
							['Espera promedio', n1(H.espera) + ' min', n1(M.espera) + ' min'],
							['Viajes de más de una hora', pc1(H.mas60), pc1(M.mas60)],
							[
								'Personas que no caben en el primer autobús',
								pc1(H.dejados),
								pc1(M.dejados),
							],
							[
								'Gasto promedio por viaje',
								'$' + n2(C.hoy_gasto),
								'$' + n2(C.tarifa),
							],
							[
								'Población a 500 m de una parada',
								pc1(Lh.cob500),
								pc1(L.cob500),
							],
							[
								'Población a 30 min del tren',
								pc1(TREN.gente.base[30]),
								pc1(TREN.gente.matla[30]),
							],
							[
								'CO₂ al año',
								n0(A.co2_hoy) + ' mil t',
								n0(A.co2_matla) + ' mil t',
							],
						],
					},
					f: ['sitio'],
				},
				{
					t: 'Lo que puede salir mal',
					d: [
						'Falta un registro de riesgos con responsables y montos. Esta tabla es el punto de partida.',
					],
					vis: {
						k: 'tabla',
						cab: ['Riesgo', 'Qué provocaría', 'Cómo se reduce'],
						w: [3.4, 4.3, 4.4],
						filas: [
							[
								'Menos pasajeros',
								`El piloto baja de $${n2(S.piloto.bc)} a $${n2(E.sens.find((x: { n: string }) => x.n.startsWith('Demanda')).mal)} por peso con 20 % menos`,
								'Metas públicas antes de comprar más',
							],
							[
								'Rechazo a transbordar',
								'La gente deja el autobús, como pasó en ciudades de Colombia',
								'Unir el pago primero y consultar cada cambio',
							],
							[
								'Bloqueo de operadores',
								'Paros y rutas pirata en los carriles',
								'Acuerdo firmado y pago por kilómetro',
							],
							[
								'Obra más cara',
								`La red completa baja a $${n2(S.completa_l6.bc)} por peso`,
								'Carriles ligeros que se mejoran después',
							],
							[
								'Falta de potencia eléctrica',
								'Autobuses parados',
								'Estudio con CFE en los primeros seis meses',
							],
							[
								'Cambio de gobierno',
								'Proyecto a medias',
								'Etapas útiles aunque no siga la siguiente',
							],
							[
								'Autos en el carril',
								'Se pierde la velocidad',
								'Topes laterales, cámaras y multas',
							],
						],
					},
				},
				{
					t: 'Los primeros 100 días',
					frase: 'Se puede empezar sin comprar un solo autobús.',
					d: [
						'Al día 100 debe existir un convenio firmado, un conteo en marcha y una lista pública de lo que falta saber.',
					],
					orden: true,
					puntos: [
						[
							'Días 1 a 15',
							'Nombrar un responsable y publicar los datos que ya existen de rutas y concesiones.',
						],
						[
							'Días 16 a 30',
							'Instalar la mesa con las 31 empresas, los 16 municipios y pasajeros.',
						],
						[
							'Días 31 a 60',
							'Contratar el aforo y recorrer las paradas de las diez líneas del piloto.',
						],
						[
							'Días 61 a 75',
							'Pedir a CFE el estudio de potencia de los patios y a Hacienda los requisitos del análisis.',
						],
						[
							'Días 76 a 90',
							'Acordar una sola tarjeta con las rutas de hoy, el tren y el Mexibús.',
						],
						[
							'Día 100',
							'Firmar el convenio, publicar metas del piloto y abrir los primeros resultados del conteo.',
						],
					],
				},
			],
		},
		c.anexos(),
	],
} satisfies Documento as Documento
function pesosM(x: number) {
	return `$${r3(x)} M`
}

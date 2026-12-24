import { autobuses } from './autobuses'
import { $ } from './comun'
import { mesa, patron, poste, simbolo } from './piezas'

mesa('t')
$('#piezas').innerHTML =
	`<div style="background:#fff">${simbolo}</div><div style="background:#DDE6EE">${poste}</div><div>${patron}</div>`
autobuses()

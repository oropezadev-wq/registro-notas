import { chromium } from 'playwright-core';

// Prueba en navegador de secciones, cursos, matrículas, asignaciones, notas del docente y consulta del alumno.
// Requisitos: la base recién cargada con database/bd_registro_notas.sql, la API y el frontend corriendo.
// Uso: node prueba-pantallas-academicas.mjs [carpeta-de-capturas]
const BASE = process.env.BASE ?? 'http://localhost:4200';
const CAPTURAS = process.argv[2] ?? '../../docs/capturas';
let ok = 0, fallas = 0;
const revisar = (cond, texto) => { if (cond) { ok++; console.log('OK    ', texto); } else { fallas++; console.log('FALLA ', texto); } };

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const erroresConsola = [];
page.on('console', m => { if (m.type() === 'error') erroresConsola.push(m.text()); });
page.on('dialog', d => d.accept());

async function login(dni, clave) {
  await page.goto(`${BASE}/login`);
  await page.fill('#dni', dni);
  await page.fill('#contrasena', clave);
  await page.click('button[type=submit]');
}

/** Elige en un select la opción cuyo texto contiene el texto indicado. */
async function elegir(selector, texto) {
  const valor = await page.$eval(selector, (select, t) => {
    const opcion = [...select.options].find(o => o.textContent.includes(t));
    return opcion ? opcion.value : null;
  }, texto);
  if (valor === null) throw new Error(`No hay opción "${texto}" en ${selector}`);
  await page.selectOption(selector, valor);
}

const textoExito = () => page.locator('.alert-success').innerText();
/** Espera a que aparezca el elemento (Angular repinta después del clic). */
const aparece = (selector, ms = 3000) => page.locator(selector).first().waitFor({ timeout: ms }).then(() => true, () => false);
const filas = () => page.locator('tbody tr').count();

// ---------- Administrador ----------
await login('10000001', 'admin123');
await page.waitForURL(/\/admin$/);
await page.locator('h2:has-text("Matrículas")').waitFor();
revisar(await page.locator('.card-body a:has-text("Abrir")').count() === 8, 'Inicio admin tiene acceso a usuarios, los 4 mantenimientos, notas, roles y reportes');
revisar(await page.locator('a.nav-link:has-text("Asignaciones")').isVisible(), 'El menú del admin muestra Asignaciones');

// Secciones
await page.click('a.nav-link:has-text("Secciones")');
await page.waitForURL(/\/admin\/secciones/);
await page.locator('tbody tr').nth(1).waitFor();
revisar(await filas() === 2, 'Secciones lista las 2 de la base');
revisar((await page.locator('tbody tr').first().innerText()).includes('3 / 30'), 'Muestra matriculados / capacidad (3 / 30)');
await page.click('button:has-text("Registrar")');
revisar(await aparece('text=Ingrese el nombre de la sección.'), 'Registrar sección vacía muestra validaciones');
await page.fill('#nombreSeccion', '4to  a');
await page.locator('#nombreSeccion').blur();
revisar((await page.inputValue('#nombreSeccion')) === '4to A', 'Ordena el nombre al salir del campo: "4to  a" queda "4to A"');
await page.selectOption('#periodoAcademico', '2026-II');
await page.click('button:has-text("Registrar")');
revisar(await aparece('.alert-danger:has-text("Ya existe la sección 4to A")'), 'No deja repetir una sección en el mismo periodo');
revisar((await page.$$eval('#periodoAcademico option', o => o.map(x => x.value))).includes('2027-I'), 'El periodo se elige de una lista (año actual y siguiente)');
await page.fill('#nombreSeccion', '5to A');
await page.fill('#capacidadMaxima', '2');
await page.click('button:has-text("Registrar")');
await page.locator('.alert-success').waitFor();
revisar((await textoExito()).includes('5to A'), 'Registra la sección 5to A');
await page.locator('tbody tr').nth(2).waitFor();
revisar(await filas() === 3, 'La tabla ahora tiene 3 secciones');
await page.screenshot({ path: `${CAPTURAS}/13-secciones.png`, fullPage: true });

// Cursos
await page.click('a.nav-link:has-text("Cursos")');
await page.waitForURL(/\/admin\/cursos/);
await page.locator('tbody tr').nth(4).waitFor();
revisar(await filas() === 5, 'Cursos lista los 5 de la base');
await elegir('select[aria-label="Filtrar por sección"]', '4to B');
revisar(await filas() === 2, 'Filtro por sección 4to B muestra 2 cursos');
await page.selectOption('select[aria-label="Filtrar por sección"]', '');
await elegir('#idSeccion', '5to A');
await page.fill('#nombreCurso', 'Historia');
await page.fill('#descripcion', 'Historia del Perú');
await page.click('button:has-text("Registrar")');
await page.locator('.alert-success').waitFor();
revisar((await textoExito()).includes('Historia'), 'Registra el curso Historia en 5to A');
await page.locator('tbody tr').nth(5).waitFor();
await page.locator('tbody tr:has-text("Historia") button[title=Editar]').click();
revisar(await aparece('text=Editar curso') && (await page.inputValue('#nombreCurso')) === 'Historia', 'Editar carga el curso en el formulario');
await page.fill('#nombreCurso', 'Historia del Perú');
await page.click('button:has-text("Guardar cambios")');
await page.locator('.alert-success').waitFor();
revisar(await aparece('tbody td.fw-semibold:has-text("Historia del Perú")'), 'Actualiza el nombre del curso');
await page.screenshot({ path: `${CAPTURAS}/14-cursos.png`, fullPage: true });

// Matrículas
await page.click('a.nav-link:has-text("Matrículas")');
await page.waitForURL(/\/admin\/matriculas/);
await page.locator('tbody tr').nth(5).waitFor();
revisar(await filas() === 6, 'Matrículas lista las 6 de la base');
await elegir('#idAlumno', '30000001');
await elegir('#idSeccionMatricula', '5to A');
await page.click('button:has-text("Matricular")');
await page.locator('.alert-success').waitFor();
revisar((await textoExito()).includes('5to A'), 'Matricula al alumno 30000001 en 5to A');
await page.locator('tbody tr').nth(6).waitFor();
await elegir('#idAlumno', '30000001');
await page.click('button:has-text("Matricular")');
await page.locator('.alert-danger').waitFor();
revisar((await page.locator('.alert-danger').innerText()).includes('ya está matriculado'), 'Avisa si el alumno ya está matriculado en la sección');
await page.fill('input[type=search]', '30000001');
revisar(await filas() === 2, 'Buscar por DNI muestra sus 2 matrículas');
await page.locator('tbody tr:has-text("5to A") button[title=Retirar]').click();
await page.locator('tbody tr:has-text("5to A") .badge:has-text("Retirada")').waitFor();
revisar(true, 'Retirar deja la matrícula como Retirada');
await page.fill('input[type=search]', '');
await page.screenshot({ path: `${CAPTURAS}/15-matriculas.png`, fullPage: true });

// Asignaciones
await page.click('a.nav-link:has-text("Asignaciones")');
await page.waitForURL(/\/admin\/asignaciones/);
await page.locator('tbody tr').nth(4).waitFor();
revisar(await filas() === 5, 'Asignaciones lista las 5 de la base');
await elegir('#idDocente', 'Quispe');
await elegir('#idCurso', 'Historia del Perú');
await page.click('button:has-text("Asignar")');
await page.locator('.alert-success').waitFor();
revisar((await textoExito()).includes('Historia del Perú'), 'Asigna Historia del Perú a la docente Quispe');
await page.locator('tbody tr').nth(5).waitFor();
await elegir('#idDocente', 'Quispe');
await elegir('#idCurso', 'Historia del Perú');
await page.click('button:has-text("Asignar")');
await page.locator('.alert-danger').waitFor();
revisar((await page.locator('.alert-danger').innerText()).includes('ya tiene asignado'), 'Avisa si el docente ya tiene ese curso');
await page.fill('input[aria-label="Buscar docente"]', '20000001');
const filasDocente = await page.locator('tbody tr').allInnerTexts();
revisar(filasDocente.length > 0 && filasDocente.every(f => f.includes('Quispe')), 'Busca asignaciones por el DNI del docente (20000001)');
await page.fill('input[aria-label="Buscar docente"]', '');
await page.screenshot({ path: `${CAPTURAS}/16-asignaciones.png`, fullPage: true });

// El administrador también registra notas, en cualquier curso.
await page.goto(`${BASE}/admin/notas`);
await page.locator('tbody tr:has-text("Comunicación")').first().waitFor();
revisar(await filas() >= 5, 'El administrador ve todos los cursos activos para registrar notas');
await page.locator('tbody tr:has-text("Comunicación") a:has-text("Notas")').first().click();
await page.waitForURL(/\/admin\/notas\/\d+$/);
const filaAdmin = page.locator('tbody tr:has-text("30000003")');
await filaAdmin.waitFor();
await filaAdmin.locator('button[title="Agregar nota"]').click();
await page.fill('#calificacion', '14');
await page.click('button:has-text("Registrar nota")');
await page.locator('.alert-success').waitFor();
revisar((await textoExito()).includes('Evaluación 1'), 'El administrador registra una nota en un curso de otro docente');
revisar(await aparece('a:has-text("Todos los cursos")'), 'Desde las notas, el administrador vuelve a la lista de todos los cursos');
await page.screenshot({ path: `${CAPTURAS}/22-notas-administrador.png`, fullPage: true });
await page.click('button:has-text("Salir")');

// ---------- Docente ----------
await login('20000001', 'docente123');
await page.waitForURL(/\/docente$/);
await page.locator('a:has-text("Registrar notas")').nth(2).waitFor();
revisar(await page.locator('a:has-text("Registrar notas")').count() === 3, 'La docente ve sus 3 cursos (incluye el recién asignado)');
await page.locator('.card:has-text("4to A") a:has-text("Registrar notas")').click();
await page.waitForURL(/\/docente\/curso\/1$/);
const fila = page.locator('tbody tr:has-text("30000001")');
await fila.waitFor();
revisar(await filas() === 3, 'Matemática 4to A muestra sus 3 alumnos');
await page.fill('input[aria-label="Buscar alumno"]', '30000001');
revisar(await filas() === 1 && (await page.locator('tbody tr').first().innerText()).includes('Mendoza'), 'Busca al alumno por DNI (30000001)');
await page.fill('input[aria-label="Buscar alumno"]', '');
revisar((await fila.innerText()).includes('9.60'), 'Promedio del alumno 30000001 sobre el 100 %: (15x30 + 17x30) / 100 = 9.60 (la Ev. 3 pendiente cuenta 0)');
await fila.locator('button[title="Agregar nota"]').click();
revisar((await page.inputValue('#nombreEvaluacion')) === 'Evaluación 3', 'Sugiere el nombre "Evaluación 3"');
revisar(await page.locator('#numeroEvaluacion').evaluate(e => e.selectedOptions[0]?.textContent?.trim()) === 'Ev. 3',
  'Sugiere la evaluación libre (Ev. 3)');
revisar(await page.locator('#numeroEvaluacion option:has-text("Ev. 1")').isDisabled(), 'No deja elegir una evaluación que ya tiene nota');
revisar((await page.inputValue('#ponderacion')) === '40', 'Sugiere el peso que queda (40 %)');
await page.fill('#ponderacion', '50');
await page.fill('#calificacion', '18');
await page.locator('#ponderacion').blur();
revisar(await aparece('text=Solo quedan 40 %.'), 'No deja pasar del 100 % de peso');
await page.fill('#calificacion', '21');
await page.locator('#calificacion').blur();
revisar(await aparece('text=Entre 0 y 20.'), 'Valida la nota de 0 a 20');
await page.fill('#calificacion', '18');
await page.fill('#ponderacion', '40');
await page.click('button:has-text("Registrar nota")');
await page.locator('.alert-success').waitFor();
await page.waitForFunction(() => document.querySelector('tbody tr:nth-child(1)') !== null);
await page.waitForTimeout(400);
revisar((await fila.innerText()).includes('16.80'), 'Registra la 3.a nota y el promedio pasa a 16.80');
revisar(await fila.locator('button[title="Agregar nota"]').count() === 0, 'Con 3 notas ya no se puede agregar otra');
await page.screenshot({ path: `${CAPTURAS}/17-notas-docente.png`, fullPage: true });

await fila.locator('button[title="Editar Evaluación 3"]').click();
revisar(await aparece('text=Editar nota'), 'Clic en la nota abre la edición');
await page.fill('#calificacion', '8');
await page.click('button:has-text("Guardar cambios")');
await page.locator('.alert-success').waitFor();
await page.waitForTimeout(400);
revisar((await fila.innerText()).includes('12.80'), 'Al editar a 8 el promedio se recalcula (12.80)');
revisar(await fila.locator('.text-danger:has-text("8")').count() === 1, 'La directiva pinta en rojo la nota desaprobatoria');
await fila.locator('button[title="Eliminar nota"]').last().click();
await page.locator('.alert-success:has-text("Se eliminó")').waitFor();
await page.waitForTimeout(400);
revisar((await fila.innerText()).includes('9.60'), 'Eliminar la nota vuelve el promedio a 9.60');

// Al borrar la Ev. 1, la Ev. 2 no se corre a la primera columna.
await fila.locator('button[title="Eliminar nota"]').first().click();
await page.locator('.alert-success:has-text("Se eliminó")').waitFor();
await page.waitForTimeout(400);
revisar((await fila.locator('td').nth(1).innerText()).includes('Pendiente') && (await fila.locator('td').nth(2).innerText()).includes('17'),
  'Al borrar la Ev. 1 queda pendiente y la Ev. 2 sigue en su columna');
await fila.locator('button[title="Agregar nota"]').click();
revisar(await page.locator('#numeroEvaluacion').evaluate(e => e.selectedOptions[0]?.textContent?.trim()) === 'Ev. 1'
  && (await page.inputValue('#nombreEvaluacion')) === 'Evaluación 1', 'Propone llenar la Ev. 1 que quedó libre');
await page.fill('#calificacion', '15');
await page.click('button:has-text("Registrar nota")');
await page.locator('.alert-success:has-text("registró")').waitFor();
await page.waitForTimeout(400);
revisar((await fila.locator('td').nth(1).innerText()).includes('15') && (await fila.innerText()).includes('9.60'),
  'La Ev. 1 vuelve a su columna y el promedio a 9.60');

await page.goto(`${BASE}/docente/curso/2`);
await page.locator('.alert-danger').waitFor();
revisar((await page.locator('.alert-danger').innerText()).includes('no está asignado'), 'Un curso ajeno muestra el 403 de la API');

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${BASE}/docente/curso/1`);
await page.locator('tbody tr').first().waitFor();
const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
revisar(ancho <= 390, `Notas en celular sin desplazamiento horizontal (ancho ${ancho})`);
await page.screenshot({ path: `${CAPTURAS}/19-notas-celular.png`, fullPage: true });
await page.setViewportSize({ width: 1280, height: 800 });
await page.goto(`${BASE}/docente`);
await page.click('button:has-text("Salir")');

// ---------- Alumno ----------
await login('30000001', 'alumno123');
await page.waitForURL(/\/alumno$/);
await page.locator('a:has-text("Ver mis notas")').first().click();
await page.waitForURL(/\/alumno\/notas$/);
await page.locator('.tarjeta-curso').first().waitFor();
const matematica = page.locator('.tarjeta-curso:has-text("Matemática")');
revisar((await matematica.innerText()).includes('9.60'), 'El alumno ve su promedio de Matemática (9.60)');
revisar((await matematica.innerText()).includes('60 % del peso evaluado'), 'Muestra cuánto del peso ya fue evaluado (60 %)');
revisar(await matematica.locator('tbody tr').count() === 3, 'Siempre se ven las 3 evaluaciones (2 registradas y 1 pendiente)');
revisar(await page.locator('.tarjeta-curso:has-text("Ciencia") .fila-pendiente').count() === 3, 'Un curso sin notas muestra sus 3 evaluaciones como pendientes');
revisar(await page.locator('text=Promedio general').isVisible(), 'Muestra el promedio general');
await page.screenshot({ path: `${CAPTURAS}/18-mis-notas.png`, fullPage: true });
await page.goto(`${BASE}/admin/cursos`);
await page.waitForURL(/acceso-denegado/);
revisar(true, 'El alumno no puede entrar a /admin/cursos');

revisar(erroresConsola.filter(e => !e.includes('403') && !e.includes('Failed to load resource')).length === 0,
  `Sin errores en consola (${erroresConsola.join(' | ')})`);

await browser.close();
console.log(`\nResultado: ${ok} correctas, ${fallas} con falla`);
process.exitCode = fallas === 0 ? 0 : 1;

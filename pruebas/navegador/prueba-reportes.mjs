import { chromium } from 'playwright-core';

// Prueba en navegador del reporte del administrador (/admin/reportes).
// Calcula los valores esperados por su cuenta con los datos de la API y los compara con la pantalla.
// Requisitos: la base recién cargada con database/bd_registro_notas.sql, la API y el frontend corriendo.
// Uso: node prueba-reportes.mjs [carpeta-de-capturas]
const BASE = process.env.BASE ?? 'http://localhost:4200';
const API = process.env.API ?? 'http://localhost:9091/api';
const CAPTURAS = process.argv[2] ?? '../../docs/capturas';
let ok = 0, fallas = 0;
const revisar = (cond, texto) => { if (cond) { ok++; console.log('OK    ', texto); } else { fallas++; console.log('FALLA ', texto); } };

// ---------- Cálculo esperado (independiente del código de Angular) ----------
async function llamar(token, ruta, metodo = 'GET', cuerpo) {
  const r = await fetch(`${API}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined
  });
  if (!r.ok) throw new Error(`${metodo} ${ruta} -> ${r.status}`);
  return r.status === 204 ? null : r.json();
}

const redondear = n => Math.round(n * 100) / 100;

async function esperado(token) {
  const cursos = (await llamar(token, '/cursos')).filter(c => c.estado);
  const matriculas = (await llamar(token, '/matriculas')).filter(m => m.estado);
  const resultado = new Map();
  for (const c of cursos) {
    const notas = await llamar(token, `/notas?idCurso=${c.idCurso}`);
    const alumnos = matriculas.filter(m => m.seccion.idSeccion === c.seccion.idSeccion).map(m => m.alumno.idAlumno);
    const promedios = [];
    for (const id of alumnos) {
      const propias = notas.filter(n => n.alumno.idAlumno === id);
      const pesos = propias.reduce((s, n) => s + Number(n.ponderacion), 0);
      if (propias.length && pesos) {
        promedios.push(redondear(propias.reduce((s, n) => s + Number(n.calificacion) * Number(n.ponderacion), 0) / pesos));
      }
    }
    resultado.set(`${c.seccion.nombreSeccion}|${c.nombre}`, {
      evaluados: `${promedios.length}/${alumnos.length}`,
      promedio: promedios.length ? redondear(promedios.reduce((s, p) => s + p, 0) / promedios.length).toFixed(2) : '-',
      aprobados: String(promedios.filter(p => p >= 10.5).length),
      desaprobados: String(promedios.filter(p => p < 10.5).length)
    });
  }
  return resultado;
}

/** Lee las filas del reporte en pantalla: sección|curso -> columnas. */
async function leerPantalla(page) {
  return page.$$eval('.reporte-seccion', tarjetas => {
    const filas = {};
    for (const t of tarjetas) {
      const seccion = t.querySelector('.card-header .fw-semibold').childNodes[0].textContent.trim();
      for (const tr of t.querySelectorAll('tbody tr')) {
        const td = [...tr.querySelectorAll('td')].map(x => x.innerText.trim());
        filas[`${seccion}|${td[0]}`] = {
          evaluados: td[2].split('\n')[0].trim(), promedio: td[3], aprobados: td[4], desaprobados: td[5], docente: td[1]
        };
      }
    }
    return filas;
  });
}

async function aparece(page, selector, ms = 5000) {
  try { await page.waitForSelector(selector, { timeout: ms }); return true; } catch { return false; }
}

// ---------- Prueba ----------
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const erroresConsola = [];
page.on('console', m => { if (m.type() === 'error') erroresConsola.push(m.text()); });

async function login(dni, clave) {
  await page.goto(`${BASE}/login`);
  await page.fill('#dni', dni);
  await page.fill('#contrasena', clave);
  await page.click('button[type=submit]');
}

try {
  const admin = (await llamar(null, '/auth/login', 'POST', { dni: '10000001', contrasena: 'admin123' })).token;

  // 1. El administrador llega al reporte desde el menú.
  await login('10000001', 'admin123');
  await page.waitForURL('**/admin');
  revisar(await page.isVisible('a.card[href="/admin/reportes"], a[href="/admin/reportes"]'), 'El inicio del administrador tiene el acceso a Reportes');
  await page.click('nav a[href="/admin/reportes"]');
  await page.waitForURL('**/admin/reportes');
  revisar(await aparece(page, '.reporte-seccion'), 'El reporte carga las secciones');
  revisar((await page.title()) === 'Reportes', 'El título de la pestaña es "Reportes"');

  // 2. Cada curso coincide con el cálculo independiente.
  let esperados = await esperado(admin);
  let pantalla = await leerPantalla(page);
  revisar(Object.keys(pantalla).length === esperados.size, `Se muestran los ${esperados.size} cursos activos`);
  for (const [clave, e] of esperados) {
    const p = pantalla[clave];
    revisar(p && p.evaluados === e.evaluados && p.promedio === e.promedio && p.aprobados === e.aprobados && p.desaprobados === e.desaprobados,
      `${clave.replace('|', ' / ')}: evaluados ${e.evaluados}, promedio ${e.promedio}, aprobados ${e.aprobados}, desaprobados ${e.desaprobados}` +
      (p ? '' : ' (no aparece)'));
  }
  revisar(Object.values(pantalla).some(p => p.docente && p.docente !== 'Sin docente'), 'Muestra el docente asignado a los cursos');
  revisar((await page.textContent('#total-cursos')).trim() === String(esperados.size), 'La tarjeta de cursos activos cuadra');
  await page.screenshot({ path: `${CAPTURAS}/20-reportes.png`, fullPage: true });

  // 3. Filtro por periodo: se crea una sección de otro periodo con un curso sin notas.
  const seccion = await llamar(admin, '/secciones', 'POST', { nombreSeccion: '5to C', periodoAcademico: '2027-I', capacidadMaxima: 20, estado: true });
  await llamar(admin, '/cursos', 'POST', { nombre: 'Historia', descripcion: null, seccion: { idSeccion: seccion.idSeccion }, estado: true });
  await page.reload();
  await aparece(page, '.reporte-seccion');
  const periodos = await page.$$eval('#filtroPeriodo option', o => o.map(x => x.value));
  revisar(periodos.includes('2027-I') && periodos.includes('2026-II'), 'El filtro ofrece los dos periodos');
  revisar((await page.$$eval('.reporte-seccion .card-header', h => h.map(x => x.innerText)))[0].includes('2027-I'),
    'El periodo más reciente aparece primero');
  await page.selectOption('#filtroPeriodo', '2027-I');
  const visibles = await page.$$eval('.reporte-seccion .card-header', h => h.map(x => x.innerText));
  revisar(visibles.length === 1 && visibles[0].includes('5to C'), 'Al filtrar 2027-I solo queda la sección 5to C');
  const historia = Object.values(await leerPantalla(page))[0];
  revisar(historia.evaluados === '0/0' && historia.promedio === '-' && historia.docente === 'Sin docente',
    'Un curso sin alumnos ni docente muestra 0/0, "-" y "Sin docente"');
  revisar((await page.textContent('#promedio-general')).trim() === '-', 'Sin notas en el periodo, el promedio general es "-"');
  await page.selectOption('#filtroPeriodo', '');
  revisar((await page.$$('.reporte-seccion')).length >= 2, 'Con "Todos los periodos" vuelven todas las secciones');

  // 4. El reporte refleja una nota nueva del docente.
  const docente = (await llamar(null, '/auth/login', 'POST', { dni: '20000001', contrasena: 'docente123' })).token;
  // Se busca un curso del docente con algún alumno todavía sin notas.
  let curso, sinNotas;
  for (const c of await llamar(docente, '/docente/cursos')) {
    const alumnos = await llamar(docente, `/docente/cursos/${c.idCurso}/alumnos`);
    const notas = await llamar(docente, `/notas?idCurso=${c.idCurso}`);
    sinNotas = alumnos.find(a => !notas.some(n => n.alumno.idAlumno === a.idAlumno));
    curso = c;
    if (sinNotas) break;
  }
  const clave = `${curso.seccion.nombreSeccion}|${curso.nombre}`;
  const antes = (await leerPantalla(page))[clave];
  if (sinNotas) {
    await llamar(docente, '/notas', 'POST', { idCurso: curso.idCurso, idAlumno: sinNotas.idAlumno, nombreEvaluacion: 'Práctica 1', calificacion: 6, ponderacion: 30, numeroEvaluacion: 1 });
    await page.reload();
    await aparece(page, '.reporte-seccion');
    const despues = (await leerPantalla(page))[clave];
    const [ea] = antes.evaluados.split('/').map(Number);
    const [ed] = despues.evaluados.split('/').map(Number);
    revisar(ed === ea + 1 && Number(despues.desaprobados) === Number(antes.desaprobados) + 1,
      `Tras registrar un 6 en ${curso.nombre}, sube en 1 evaluados y desaprobados`);
    esperados = await esperado(admin);
    revisar(despues.promedio === esperados.get(clave).promedio, `El promedio de ${curso.nombre} se recalcula (${despues.promedio})`);
  } else {
    revisar(false, `Hay un alumno sin notas en ${curso.nombre} para probar el recálculo`);
  }

  // 5. Impresión: el menú y los controles se ocultan.
  await page.emulateMedia({ media: 'print' });
  revisar(!(await page.isVisible('nav.navbar')) && !(await page.isVisible('#filtroPeriodo')), 'Al imprimir se ocultan el menú y el filtro');
  await page.emulateMedia({ media: 'screen' });

  // 6. Celular: sin desplazamiento horizontal de la página.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await aparece(page, '.reporte-seccion');
  const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  revisar(desborde <= 0, `En celular no hay desplazamiento horizontal (${desborde}px)`);
  await page.setViewportSize({ width: 1280, height: 800 });

  // 7. Un docente no puede entrar al reporte.
  await page.evaluate(() => sessionStorage.clear());
  await login('20000001', 'docente123');
  await page.waitForURL('**/docente');
  await page.goto(`${BASE}/admin/reportes`);
  await page.waitForURL('**/acceso-denegado');
  revisar(page.url().endsWith('/acceso-denegado'), 'Un docente que abre /admin/reportes va a acceso denegado');
  revisar(!(await page.isVisible('nav a[href="/admin/reportes"]')), 'El menú del docente no muestra Reportes');

  revisar(erroresConsola.length === 0, `Sin errores en la consola (${erroresConsola.length})`);
  if (erroresConsola.length) console.log(erroresConsola.join('\n'));
} catch (e) {
  fallas++;
  console.log('FALLA  error inesperado:', e.message);
} finally {
  await browser.close();
}

console.log(`\nResultado: ${ok} correctas, ${fallas} fallas`);
process.exit(fallas ? 1 : 0);

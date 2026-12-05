import { chromium } from 'playwright-core';

// Dirección del frontend; por defecto ng serve en el puerto 4200.
const BASE = process.env.BASE ?? 'http://localhost:4200';
// Carpeta donde se guardan las capturas (por defecto docs/capturas del repo).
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

// 1. Ruta protegida sin sesión
await page.goto(`${BASE}/admin/usuarios`);
await page.waitForURL(/\/login/);
revisar(page.url().endsWith('/login'), 'Sin sesión, /admin/usuarios redirige al login');
await page.screenshot({ path: `${CAPTURAS}/01-login.png` });

// 2. Validaciones y credenciales incorrectas
await page.click('button[type=submit]');
await page.locator('text=Ingrese su DNI.').waitFor({ timeout: 3000 }).catch(() => {});
revisar(await page.locator('text=Ingrese su DNI.').isVisible(), 'Login vacío muestra validaciones');
await login('10000001', 'otraclave');
await page.locator('.alert-danger').waitFor();
revisar((await page.locator('.alert-danger').innerText()).includes('DNI o contraseña incorrectos'), 'Contraseña incorrecta muestra mensaje de la API');

// 3. Login admin
await login('10000001', 'admin123');
await page.waitForURL(/\/admin$/);
await page.locator('text=Usuarios registrados').waitFor();
await page.waitForTimeout(500);
revisar(true, 'Admin entra a /admin');
revisar((await page.locator('.fs-2').first().innerText()).trim() === '10', 'Inicio admin muestra 10 usuarios');
await page.screenshot({ path: `${CAPTURAS}/02-inicio-admin.png` });

// 4. Lista de usuarios
await page.click('a.nav-link:has-text("Usuarios")');
await page.waitForURL(/\/admin\/usuarios/);
await page.locator('tbody tr').nth(9).waitFor();
revisar(await page.locator('tbody tr').count() === 10, 'La tabla lista los 10 usuarios de la API');
await page.screenshot({ path: `${CAPTURAS}/03-usuarios-lista.png`, fullPage: true });

// 5. Filtro por rol y texto
await page.selectOption('select[aria-label="Filtrar por rol"]', 'DOCENTE');
revisar(await page.locator('tbody tr').count() === 3, 'Filtro por rol Docente muestra 3');
await page.selectOption('select[aria-label="Filtrar por rol"]', '');
await page.fill('input[type=search]', 'valeria');
revisar(await page.locator('tbody tr').count() === 1, 'Búsqueda por nombre muestra 1');
await page.fill('input[type=search]', '');

// 6. Registrar docente con validaciones
await page.click('button:has-text("Registrar")');
await page.locator('text=Seleccione el rol.').waitFor({ timeout: 3000 }).catch(() => {});
revisar(await page.locator('text=Seleccione el rol.').isVisible(), 'Registrar vacío muestra validaciones');
await page.selectOption('#idRol', { label: 'Docente' });
revisar(await page.locator('text=Datos del docente').isVisible(), 'Al elegir Docente aparecen sus campos');
await page.locator('#dni').pressSequentially('2a0000001');
revisar((await page.inputValue('#dni')) === '20000001', 'La directiva appSoloNumeros quita letras');
await page.locator('#dni').blur();
await page.locator('text=Ya existe un usuario con ese DNI.').waitFor({ timeout: 4000 });
revisar(true, 'Validador asíncrono detecta DNI repetido');
await page.fill('#dni', '20000009');
await page.fill('#nombre', 'Rosa');
await page.fill('#apellido', 'León Prado');
await page.fill('#email', 'rleon@colegio.edu.pe');
await page.fill('#password', 'docente123');
await page.fill('#especialidad', 'Historia');
await page.fill('#gradoAcademico', 'Licenciada en Educación');
await page.fill('#telefonoDocente', '987000111');
await page.waitForTimeout(700);
await page.screenshot({ path: `${CAPTURAS}/04-usuarios-registro-docente.png`, fullPage: true });
await page.click('button:has-text("Registrar")');
await page.locator('.alert-success').waitFor();
revisar((await page.locator('.alert-success').innerText()).includes('Se registró a Rosa León Prado'), 'Registra docente nuevo');
await page.locator('tbody tr').nth(10).waitFor();
revisar(await page.locator('tbody tr:has-text("20000009")').count() === 1, 'El docente nuevo aparece en la tabla');

// 7. Editar
await page.locator('tbody tr:has-text("20000009") button[title=Editar]').click();
revisar(await page.locator('#dni').isDisabled(), 'Al editar, el DNI queda bloqueado');
revisar((await page.inputValue('#especialidad')) === 'Historia', 'Al editar se cargan los datos del docente');
await page.fill('#nombre', 'Rosa María');
await page.screenshot({ path: `${CAPTURAS}/05-usuarios-edicion.png`, fullPage: true });
await page.click('button:has-text("Guardar cambios")');
await page.locator('.alert-success:has-text("Se actualizó")').waitFor();
await page.locator('tbody tr:has-text("Rosa María")').waitFor({ timeout: 3000 }).catch(() => {});
revisar(await page.locator('tbody tr:has-text("Rosa María")').count() === 1, 'Edita el nombre');

// 8. Desactivar
await page.locator('tbody tr:has-text("20000009") button[title=Desactivar]').click();
await page.locator('.alert-success:has-text("Se desactivó")').waitFor();
await page.waitForTimeout(500);
revisar((await page.locator('tbody tr:has-text("20000009")').innerText()).includes('Inactivo'), 'Desactiva al usuario');
revisar(await page.locator('tbody tr:has-text("10000001") button[title=Desactivar]').count() === 0, 'El admin no puede desactivarse a sí mismo');
await page.screenshot({ path: `${CAPTURAS}/06-usuarios-desactivado.png`, fullPage: true });

// 9. Salir; usuario desactivado no entra
await page.click('button:has-text("Salir")');
await page.waitForURL(/\/login/);
await login('20000009', 'docente123');
await page.locator('.alert-danger').waitFor();
revisar((await page.locator('.alert-danger').innerText()).includes('desactivado'), 'Usuario desactivado no puede iniciar sesión');

// 10. Docente
await login('20000001', 'docente123');
await page.waitForURL(/\/docente$/);
await page.locator('.card h2').first().waitFor();
revisar(await page.locator('.card h2').count() === 2, 'Docente ve sus 2 cursos asignados');
await page.screenshot({ path: `${CAPTURAS}/07-inicio-docente.png` });
await page.goto(`${BASE}/admin/usuarios`);
await page.waitForURL(/acceso-denegado/);
revisar(true, 'Docente que entra a /admin/usuarios va a Acceso denegado (roleGuard)');
await page.screenshot({ path: `${CAPTURAS}/08-acceso-denegado.png` });
await page.goto(`${BASE}/login`);
await page.waitForURL(/\/docente$/);
revisar(true, 'Con sesión, /login lleva al inicio del rol (loginGuard)');

// 11. Alumno
await page.click('button:has-text("Salir")');
await login('30000001', 'alumno123');
await page.waitForURL(/\/alumno$/);
await page.locator('.card h2').first().waitFor();
revisar(await page.locator('.card h2').count() === 3, 'Alumno ve los 3 cursos de su sección');
await page.screenshot({ path: `${CAPTURAS}/09-inicio-alumno.png` });

// 12. 404
await page.goto(`${BASE}/no-existe`);
revisar(await page.locator('text=La página que busca no existe.').isVisible(), 'Ruta inexistente muestra 404');
await page.screenshot({ path: `${CAPTURAS}/10-no-encontrado.png` });

// 13. Vencimiento del token: se fuerza que venza en 3 s y se recarga
await page.goto(`${BASE}/alumno`);
await page.evaluate(() => {
  const s = JSON.parse(sessionStorage.getItem('sesion_notas'));
  s.expiraEn = Date.now() + 3000;
  sessionStorage.setItem('sesion_notas', JSON.stringify(s));
});
await page.reload();
await page.waitForURL(/motivo=expirada/, { timeout: 8000 });
revisar(await page.locator('text=Su sesión expiró').isVisible(), 'Al vencer el token la sesión se cierra sola y avisa');
await page.screenshot({ path: `${CAPTURAS}/11-sesion-expirada.png` });

// 13b. Roles: se listan los 3 roles y se edita la descripción (el nombre es fijo)
await login('10000001', 'admin123');
await page.waitForURL(/\/admin$/);
await page.goto(`${BASE}/admin/roles`);
await page.locator('tbody tr').first().waitFor();
revisar(await page.locator('tbody tr').count() === 3, 'La pantalla de roles lista ADMIN, DOCENTE y ALUMNO');
await page.locator('tbody tr').filter({ hasText: /\(ALUMNO\)/ }).locator('button[title="Editar descripción"]').click();
await page.fill('#descripcionRol', 'Estudiante matriculado en una sección');
await page.click('button:has-text("Guardar")');
await page.locator('.alert-success').waitFor();
revisar((await page.locator('.alert-success').innerText()).includes('ALUMNO'), 'Se edita la descripción del rol ALUMNO');
const descripcionNueva = await page.locator('tbody tr:has-text("Estudiante matriculado en una sección")')
  .waitFor({ timeout: 5000 }).then(() => true, () => false);
revisar(descripcionNueva, 'La tabla muestra la descripción nueva');
await page.screenshot({ path: `${CAPTURAS}/21-roles.png` });
await page.click('button:has-text("Salir")');
await page.waitForURL(/\/login/);

// 14. Celular
await page.setViewportSize({ width: 390, height: 844 });
await login('10000001', 'admin123');
await page.waitForURL(/\/admin$/);
await page.goto(`${BASE}/admin/usuarios`);
await page.locator('tbody tr').first().waitFor();
const anchoPagina = await page.evaluate(() => document.documentElement.scrollWidth);
revisar(anchoPagina <= 390, `En celular no hay desplazamiento horizontal (ancho ${anchoPagina})`);
await page.screenshot({ path: `${CAPTURAS}/12-usuarios-celular.png`, fullPage: true });

revisar(erroresConsola.filter(e => !e.includes('401') && !e.includes('Failed to load resource')).length === 0,
  `Sin errores en consola (${erroresConsola.join(' | ')})`);

await browser.close();
console.log(`\nResultado: ${ok} correctas, ${fallas} con falla`);

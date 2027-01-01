# Pruebas del servidor de Smarter DAO

Ejecutar los comandos desde `server-auth`.

## Pruebas de lógica

```sh
npm test
```

Ejecuta 22 pruebas de propuestas, planificación, asignaciones y entregas con el ejecutor integrado de Node.js (`node:test`) y las aserciones de `node:assert/strict`.
El auxiliar `load-current-service.mjs` carga los servicios actuales y sus dependencias, sustituyendo únicamente el repositorio por un doble en memoria. No requiere PostgreSQL ni arrancar la aplicación.
Las comprobaciones de solicitudes simultáneas de este grupo verifican la lógica con ese doble; no demuestran por sí solas la concurrencia real de PostgreSQL.

## Fotos de perfil

Las fotos de perfil tienen además seis pruebas de validación, registro y
guardado/consulta/eliminación con un repositorio en memoria:

```sh
npm run test:profile
```

Comprueban JPG/PNG, el límite de 2 MB, el rechazo de contenido inválido y que
solo se actualice la foto del usuario autenticado. No necesitan PostgreSQL.

## Integración con PostgreSQL

```sh
npm run test:integration
```

Requiere las dependencias instaladas, el cliente Prisma generado, el esquema de la base de datos actualizado y PostgreSQL accesible mediante `DATABASE_URL` en `server-auth/.env`. Las pruebas HTTP utilizan también `JWT_SECRET` de ese archivo. No hace falta arrancar el frontend ni el backend.

Los scripts se ejecutan uno tras otro:

- `proposals-postgres.cjs`: propuestas y revisión.
- `scope-postgres.cjs`: planificación, revisión y control de versiones.
- `team-postgres.cjs`: asignaciones, permisos y vistas por usuario mediante HTTP.
- `deliveries-postgres.cjs`: entregas del consultor, enlace obligatorio, correcciones, historial y finalización mediante HTTP.

Cada script crea sus propios datos dentro de una transacción y provoca su reversión al terminar. Los candidatos se limitan a los usuarios de prueba y se comprueba que no permanezcan guardados los usuarios y proyectos temporales. Las secuencias de identificadores de PostgreSQL pueden avanzar aunque la transacción se revierta. Es preferible usar una base de datos de desarrollo o de pruebas.

`load-current-api.cjs` y los scripts HTTP utilizan esbuild para cargar los módulos actuales sustituyendo el cliente Prisma por el de la transacción de prueba. Esta transacción exterior sirve para aislar los datos; no reproduce las transacciones independientes ni los reintentos del servidor en producción.

Para ejecutar únicamente el recorrido HTTP de entregas:

```sh
node tests/deliveries-postgres.cjs
```

## Carga de demostración

```sh
npm run test:seed
```

Ejecuta seis pruebas de `demo-seed.test.cjs` sobre la carga incluida en
`prisma/seed-demo.cjs`:

- Coherencia del catálogo ficticio y sus referencias, sin identificadores,
  hashes de contraseña ni fotos personales exportados.
- Creación de los diez usuarios y diez proyectos, acceso mediante las rutas
  reales de inicio de sesión, perfiles, proyectos y panel maestro.
- Repetición y actualización de la demo anterior sin duplicar registros ni sobrescribir cambios o cuentas añadidas.
- Rechazo de una base con otros datos sin modificarlos.
- Reversión completa de la transacción si falla una inserción intermedia.
- Adaptación de fechas para probar los hitos pendientes en instalaciones futuras.

Requiere PostgreSQL accesible mediante `DATABASE_URL`, Prisma Client generado,
`JWT_SECRET` y permisos para crear y eliminar un esquema de prueba. No hace falta
arrancar la aplicación. Se crea un esquema con nombre aleatorio, se aplican las
migraciones incluidas y se elimina al terminar. Las operaciones de limpieza solo
se permiten sobre ese esquema y se comprueba que la huella de los registros de
la base original no haya cambiado. Si el proceso se interrumpe de forma forzada,
el esquema temporal podría permanecer hasta su limpieza manual.

## Todos los grupos

```sh
npm run test:all
```

Estas pruebas no automatizan el navegador. La revisión visual, el teclado y la adaptación móvil se comprueban por separado.

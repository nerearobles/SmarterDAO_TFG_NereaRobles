# Smarter DAO

Aplicación web para gestionar proyectos software entre clientes y profesionales autónomos. Permite presentar propuestas, planificar el trabajo mediante hitos, asignar desarrolladores y revisar entregas hasta completar el proyecto.

Este repositorio contiene la versión desarrollada por **Nerea Robles** como Trabajo Fin de Grado en la ETSIT de la Universidad Politécnica de Madrid. Incluye una interfaz React, una API en Node.js y Express y persistencia en PostgreSQL mediante Prisma ORM.

Smarter DAO es también el nombre del proyecto general del que forma parte este trabajo. La implementación de este repositorio se centra en la **gestión de proyectos**. La línea de organización descentralizada con Virto y el ecosistema Polkadot se desarrolla por separado y su integración en esta interfaz queda fuera del alcance de esta versión.

## Funcionalidades

- Registro, inicio y cierre de sesión de clientes y desarrolladores.
- Consulta y edición de perfiles, incluida una foto JPG/PNG de hasta 2 MB.
- Habilitación de desarrolladores para actuar como consultores.
- Creación de propuestas en borrador, envío, revisión y solicitud de cambios.
- Planificación de hitos con descripción, importe y fecha prevista; guardado, envío y aprobación del plan.
- Asignación aleatoria de consultores y desarrolladores entre los candidatos elegibles.
- Aceptación o rechazo de asignaciones y reintento de los hitos sin candidato.
- Presentación de entregas mediante descripción y enlace obligatorio, revisión del cliente e historial de correcciones.
- Seguimiento del progreso y de pagos simulados.
- Valoraciones al finalizar los proyectos y consulta de su media en el perfil.
- Paneles por participante, ayuda integrada y adaptación a pantallas estrechas.

## Tipos de cuenta y responsabilidades

| Participante          | Responsabilidad                                                                                                                                                    |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cliente (`client`)    | Crea la propuesta, revisa el plan y acepta las entregas o solicita correcciones.                                                                                   |
| Desarrollador (`dev`) | Completa su perfil profesional y responde a las asignaciones de sus hitos.                                                                                         |
| Consultor             | Es un desarrollador habilitado con `canConsult`, asignado a un proyecto para coordinarlo. Revisa la propuesta, prepara el plan y presenta las entregas al cliente. |

El consultor no constituye un tercer tipo de cuenta: utiliza el acceso de desarrollador. Puede recibir también un hito como desarrollador si cumple las condiciones de selección. La comunicación y el intercambio de trabajo entre consultor y desarrolladores se realizan fuera de la aplicación.

## Tecnologías y arquitectura

| Parte        | Tecnologías                                                               |
| ------------ | ------------------------------------------------------------------------- |
| Interfaz     | React 19, React Router 7, Axios y Vite 7                                  |
| Servidor     | Node.js, Express 5, JWT y bcrypt                                          |
| Persistencia | PostgreSQL y Prisma ORM 6                                                 |
| Pruebas      | `node:test`, `node:assert/strict` y scripts de integración con PostgreSQL |

```mermaid
flowchart LR
    A["Navegador · React"] -->|HTTP / JSON| B["API · Express"]
    B --> C["Controladores y servicios"]
    C --> D["Prisma Client"]
    D --> E[(PostgreSQL)]
```

En la gestión de proyectos se separan rutas, controladores, servicios, repositorio y DTO. Los servicios comprueban participantes, estados y versiones; el repositorio realiza las operaciones Prisma y el DTO define la información pública que recibe la interfaz. Los controladores de autenticación y perfil acceden directamente a Prisma.

Las operaciones relacionadas se agrupan en transacciones. El campo `Project.version` permite rechazar cambios basados en una versión antigua, por ejemplo, al editar desde dos pestañas.

## Estructura del repositorio

```text
.
├── client-spa/
│   ├── .env.example
│   └── src/
│       ├── api/             Cliente HTTP y mensajes de error
│       ├── auth/            Sesión compartida
│       ├── components/      Componentes reutilizables
│       ├── layouts/         Marco general de navegación
│       ├── pages/           Pantallas y paneles
│       ├── routes/          Rutas del frontend
│       └── utils/           Funciones auxiliares de presentación
├── server-auth/
│   ├── .env.example
│   ├── prisma/              Modelos, migraciones y datos de demostración
│   ├── src/
│   │   ├── index.js         Arranque de Express
│   │   ├── authMiddleware.js
│   │   └── api/
│   │       ├── routes/
│   │       ├── controllers/
│   │       ├── services/
│   │       ├── repositories/
│   │       ├── dto/
│   │       └── lib/
│   └── tests/               Pruebas de lógica e integración
└── README.md
```

En `server-auth/src/api/config/` y `server-auth/src/api/models/` se conserva un adaptador histórico para un backend externo. No participa en el arranque ni en los recorridos actuales, que utilizan PostgreSQL.

## Requisitos

- **Node.js 24** y npm. La aplicación se ha comprobado con Node.js **24.24.0**.
- Una instancia de **PostgreSQL** accesible y una cuenta con permisos para crear las tablas de la base elegida.
- Dos terminales para ejecutar la API y la interfaz por separado.

Los comandos siguientes parten de la carpeta que contiene `client-spa` y `server-auth`. Los ejemplos de copia utilizan PowerShell; en otros sistemas se puede usar `cp` o copiar los archivos manualmente.

## Instalación y configuración

### 1. Crear la base de datos

Crear una base vacía, por ejemplo `smarter_dao`, desde pgAdmin o una sesión SQL con permisos suficientes:

```sql
CREATE DATABASE smarter_dao;
```

Las migraciones crearán su estructura en el paso 3. No es necesario crear las tablas manualmente.

### 2. Preparar las variables de entorno

```powershell
Copy-Item server-auth/.env.example server-auth/.env
Copy-Item client-spa/.env.example client-spa/.env
```

Editar `server-auth/.env` con los datos de conexión y un secreto propio:

```dotenv
DATABASE_URL="postgresql://USUARIO:CONTRASENA@localhost:5432/smarter_dao?schema=public"
JWT_SECRET="SUSTITUIR_POR_UN_SECRETO_ALEATORIO"
JWT_EXPIRES_IN="1h"
PORT=4000
```

`USUARIO` y `CONTRASENA` corresponden a una cuenta de PostgreSQL, no a un usuario de la aplicación. Si contienen caracteres especiales, deben codificarse para utilizarlos en una URL.

Para generar un valor aleatorio de `JWT_SECRET`:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

En `client-spa/.env`:

```dotenv
VITE_API_URL="http://localhost:4000"
```

Los archivos `.env` contienen la configuración local y no se deben publicar. Las variables `VITE_` se incorporan a la interfaz y son visibles en el navegador; los secretos y la conexión a PostgreSQL pertenecen únicamente al servidor.

### 3. Instalar el servidor y aplicar las migraciones

```sh
cd server-auth
npm ci
npx prisma generate
npx prisma migrate deploy
```

`generate` prepara Prisma Client y `migrate deploy` aplica las migraciones existentes. Ninguno de estos comandos carga cuentas ni proyectos de demostración.

### 4. Instalar la interfaz

Desde la carpeta del servidor:

```sh
cd ../client-spa
npm ci
```

## Ejecución en local

**Terminal 1**, desde `server-auth`:

```sh
npm run dev
```

**Terminal 2**, desde `client-spa`:

```sh
npm run dev
```

Abrir [http://localhost:5173](http://localhost:5173). La API escucha por defecto en [http://localhost:4000](http://localhost:4000); su ruta raíz responde `Auth server OK`.

El servidor admite mediante CORS el origen `http://localhost:5173`. Si Vite utiliza otro puerto porque este está ocupado, conviene liberarlo y volver a iniciar la interfaz. Si se cambia intencionadamente el origen, hay que ajustar CORS en `server-auth/src/index.js`. Después de editar las variables del frontend, reiniciar Vite.

## Cargar la demostración

Después de configurar el entorno, instalar las dependencias y aplicar las migraciones, ejecutar desde `server-auth`:

```sh
npm run db:seed
```

La carga crea **9 cuentas, 10 proyectos, 20 hitos, 16 asignaciones, 12 entregas y 8 valoraciones**, a partir de la instantánea ficticia incluida en `server-auth/prisma/demo-data.json`. No necesita `pg_restore`, una copia de la base original ni recursos externos.

La contraseña inicial de todas las cuentas es **`SmarterDemo!2026`**. Seleccionar el acceso **Client** o **Developer** según la tabla; los consultores utilizan Developer.

| Cuenta        | Correo                               | Acceso                |
| ------------- | ------------------------------------ | --------------------- |
| Lucía Navarro | `lucia.navarro@bravaretail.example`  | Client                |
| Marcos Vidal  | `marcos.vidal@circularis.example`    | Client                |
| Elena Campos  | `elena.campos@aulahorizonte.example` | Client                |
| Andrea Soler  | `andrea.soler@smarter.example`       | Developer; consultora |
| Diego Martín  | `diego.martin@smarter.example`       | Developer; consultor  |
| Sofía Herrera | `sofia.herrera@smarter.example`      | Developer             |
| Pablo Ríos    | `pablo.rios@smarter.example`         | Developer             |
| Nuria Vega    | `nuria.vega@smarter.example`         | Developer             |
| Adrián Costa  | `adrian.costa@smarter.example`       | Developer             |

Los nombres, organizaciones y correos son ficticios. Los enlaces son ilustrativos y no corresponden a software externo entregado. Se generan hashes nuevos para la contraseña de demostración; no se distribuyen hashes de la base original ni fotos personales. Estas credenciales están destinadas a la demostración local.

### Escenarios disponibles

| Proyecto                                | Cliente | Situación inicial                                                                                                                           |
| --------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| VoIP Call Quality Diagnostics           | Lucía   | Borrador editable.                                                                                                                          |
| 5G Site Survey Planner                  | Lucía   | Propuesta pendiente de revisión por Andrea.                                                                                                 |
| Fibre Circuit Provisioning and Handover | Lucía   | Plan en preparación por Andrea.                                                                                                             |
| Guest Wi-Fi Captive Portal              | Lucía   | Plan pendiente de aceptación del cliente.                                                                                                   |
| SD-WAN Monitoring and 5G Failover       | Lucía   | Proyecto en ejecución: entrega pendiente de revisión, historial de correcciones con una segunda entrega aceptada y otro hito en desarrollo. |
| Indoor Wi-Fi Coverage Mapping           | Lucía   | Proyecto completado, pagos simulados y valoraciones.                                                                                        |
| LoRaWAN Smart Meter Monitoring          | Marcos  | Proyecto en ejecución con una entrega pendiente del cliente y un hito de Andrea como desarrolladora; coordina Diego.                        |
| Fibre Fault Location Using OTDR         | Marcos  | Asignaciones pendientes de respuesta de Nuria, Pablo y Adrián.                                                                              |
| QPSK and 16-QAM Virtual Lab             | Elena   | Proyecto completado.                                                                                                                        |
| WebRTC Classroom Diagnostics            | Elena   | Propuesta con cambios solicitados por el consultor.                                                                                         |

### Comportamiento de la carga

- Se utiliza una **base vacía y migrada**. Si contiene otros datos y no está instalada la demostración completa, el comando se detiene sin modificarlos.
- Si ya existen las nueve cuentas y los diez proyectos de demostración, el comando no vuelve a crearlos ni sobrescribe las modificaciones realizadas desde la aplicación, incluso si se han añadido otras cuentas.
- La inserción se ejecuta en una transacción: un fallo revierte toda la carga.
- Los identificadores se generan en cada instalación. El historial conserva sus intervalos respecto al día de la carga y las fechas de los hitos pendientes se ajustan para dejar al menos una semana de margen. Las cuentas, proyectos, importes, asignaciones y estados son los de la instantánea.
- No se ofrece un comando de borrado o reinicio. Para recuperar los escenarios iniciales después de modificarlos, se puede preparar otra base vacía, cambiar `DATABASE_URL`, aplicar las migraciones y volver a cargar la demostración.

## Panel maestro opcional

Para crear una cuenta local de supervisión, ejecuta `npm run master:create` en `server-auth` después de aplicar las migraciones y, si usas la demostración, después de cargarla. Guarda la contraseña aleatoria que se muestra una sola vez. El comando admite un correo alternativo mediante `npm run master:create -- correo@dominio.example`. Nunca convierte una cuenta existente en maestro.

Usa el inicio de sesión general (`/login`). La cuenta `master` solo accede a `/master` y a su API privada. Permite consultar los proyectos, hitos y profesionales, sin intervenir en sus flujos. El registro público sigue limitado a clientes y desarrolladores.

Las gráficas usan los pagos simulados de los hitos desde la asignación del equipo. En **Payments** puedes sumar proyectos completos o hitos individuales sin duplicar importes. La selección solo modifica las gráficas y los totales de la vista. No crea pagos ni cambia el estado de los hitos.

## Probar el ciclo desde cero

También es posible utilizar una base vacía sin cargar la demostración y registrar las cuentas manualmente:

1. Registrar una cuenta de cliente y completar su perfil.
2. Registrar una cuenta de desarrollador, completar su información profesional y habilitarla para actuar como consultor. La elegibilidad comprueba nombre, especialidad, conocimientos, experiencia, idiomas y disponibilidad.
3. Registrar otro desarrollador con el perfil profesional completo. Crear las cuentas profesionales antes de enviar la propuesta permite que existan candidatos elegibles.
4. Con el cliente, crear un proyecto, revisar sus datos y guardarlo. Se crea como borrador; después hay que enviarlo desde el detalle.
5. Con el consultor asignado, revisar la propuesta, preparar los hitos, guardarlos y enviar el plan.
6. Con el cliente, aceptar el plan. Desde las cuentas seleccionadas, aceptar las asignaciones de los hitos.
7. Cuando todas las asignaciones estén aceptadas, el consultor puede presentar las entregas. El cliente las acepta o solicita correcciones.
8. Al aceptar el último hito, el proyecto se completa y se habilitan las valoraciones permitidas.

Las asignaciones son aleatorias: no se elige manualmente al candidato. Si no hay candidatos elegibles, la propuesta o el hito permanece pendiente y puede reintentarse cuando cambien las condiciones. Para cambiar de participante se puede cerrar sesión e iniciar con la otra cuenta; una misma sesión se comparte entre las pestañas del navegador.

## Pruebas y compilación

Desde `server-auth`:

```sh
npm test
npm run test:profile
npm run test:seed
npm run test:integration
```

| Comando                    | Comprobación                                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------- |
| `npm test`                 | 22 pruebas de lógica de propuestas, planificación, asignaciones y entregas.                     |
| `npm run test:profile`     | 6 pruebas de validación y persistencia simulada del perfil y las fotos.                         |
| `npm run test:seed`        | 7 pruebas de carga, acceso de las cuentas, repetición, protección de datos, reversión y fechas. |
| `npm run test:integration` | 4 scripts de integración con Prisma y PostgreSQL; dos incluyen recorridos HTTP autenticados.    |
| `npm run test:all`         | Ejecuta los cuatro grupos anteriores en secuencia.                                              |

Las pruebas de lógica y perfil utilizan dobles en memoria y no necesitan PostgreSQL. Las de integración necesitan la base migrada, Prisma Client generado y `DATABASE_URL` y `JWT_SECRET` configurados; no requieren arrancar la API ni el frontend. Crean sus datos dentro de una transacción que se revierte al terminar. Las secuencias de identificadores pueden avanzar aunque las filas se reviertan.

Las pruebas de carga utilizan un esquema temporal independiente dentro de PostgreSQL, aplican allí las migraciones y lo eliminan al terminar. Necesitan `DATABASE_URL`, `JWT_SECRET` y permisos para crear y eliminar ese esquema. Comprueban además que los registros de la base original permanezcan intactos.

Más detalles sobre aislamiento y alcance en [server-auth/tests/README.md](server-auth/tests/README.md). Estas pruebas no automatizan el navegador ni constituyen una evaluación exhaustiva de seguridad, accesibilidad o rendimiento.

Desde `client-spa`, para revisar el código de la interfaz con ESLint:

```sh
npm run lint
```

La configuración comprueba JavaScript, las reglas de los hooks y las exportaciones compatibles con la recarga de React. El comando requiere que no queden errores ni avisos y rechaza los mensajes de depuración `console.log`.

Para comprobar la compilación:

```sh
npm run build
```

El resultado se genera en `client-spa/dist`. `npm run preview` permite previsualizarlo, pero no sustituye al servidor de la API. Si se utiliza desde un origen distinto de `http://localhost:5173`, es necesario ajustar CORS como se indica en el apartado de ejecución.

## Alcance y limitaciones

- **Pagos simulados:** aceptar una entrega permite mostrar su hito como pagado. No se transfieren fondos, no hay una pasarela ni se calcula una retribución separada para el consultor.
- **Asignación aleatoria:** las valoraciones se muestran en el perfil, pero no intervienen en la selección de profesionales.
- **Entregas externas:** se registra una descripción y un enlace HTTP/HTTPS; no se aloja el trabajo entregado ni se verifica su calidad o disponibilidad.
- **Gestión de incidencias:** no hay cancelación general de proyectos, resolución automática de la falta de candidatos ni cambios de estado automáticos por retraso. Tampoco se exige que el total de los hitos coincida con la categoría de presupuesto inicial.
- **Comunicación:** no se incluyen mensajería interna, notificaciones automáticas ni postulaciones a proyectos.
- **Persistencia centralizada:** esta versión no integra blockchain, contratos inteligentes ni autenticación mediante wallet.
- **Entorno de validación:** se ha desarrollado y comprobado en local; no incluye un despliegue de producción.

# Blade House · Sistema Backend de Turnos y Reservas

API REST y sitio web para una barbería: gestión de servicios, barberos y reservas, con horarios que no se pisan, vistas con Handlebars y actualizaciones en tiempo real con Socket.io.

Proyecto final del curso de Backend. El sitio parte del proyecto frontend Blade House, adaptado para trabajar sobre esta API.

## Tecnologías

Node.js (ESM) · Express · MongoDB Atlas + Mongoose · Zod · Handlebars (`express-handlebars`) · Socket.io · Bootstrap

## Instalación

```bash
npm install
cp .env.example .env
```

Completá los valores en `.env` (ver la sección siguiente).

## Variables de entorno

| Variable | Obligatoria | Descripción |
|----------|-------------|-------------|
| `PORT` | Sí | Puerto del servidor (ej. `8080`) |
| `NODE_ENV` | Sí | Entorno de ejecución (ej. `development`) |
| `MONGO_URI` | Sí | URI de conexión a MongoDB Atlas |
| `BUSINESS_NAME` | No | Nombre del negocio (por defecto `Blade House`) |
| `BUSINESS_ADDRESS` | No | Dirección que se muestra en el sitio |
| `BUSINESS_PHONE` | No | Teléfono que se muestra en el sitio |
| `BUSINESS_EMAIL` | No | Email que se muestra en el sitio |
| `BUSINESS_CODE_PREFIX` | No | Prefijo del código de reserva (por defecto `BH`) |

Si falta una variable obligatoria, la app no inicia y muestra cuál es.

## Cómo ejecutar

```bash
npm run seed   # carga los servicios y barberos iniciales en la base
npm run dev    # servidor con recarga automática
npm start      # servidor en modo normal
```

Con el servidor corriendo:

| Página | Descripción |
|--------|-------------|
| `http://localhost:8080/` | Inicio |
| `http://localhost:8080/reservar` | Asistente de reserva (servicio, barbero, fecha, horario y datos) |
| `http://localhost:8080/mis-turnos` | Consulta y cancelación de turnos por email |
| `http://localhost:8080/views/services` | Panel: servicios en tiempo real |
| `http://localhost:8080/views/bookings` | Panel: reservas en tiempo real |

## Arquitectura en capas

```
routes → controllers → services → repositories → DAO → models (MongoDB)
```

| Capa | Carpeta | Responsabilidad |
|------|---------|-----------------|
| Routes | `src/routes/` | Definen endpoints y conectan los middlewares de validación con el controller |
| Middlewares | `src/middlewares/` | Validación de la entrada con Zod, antes de llegar a la base |
| Controllers | `src/controllers/` | Leen `req`, llaman al service, responden con `res` y emiten eventos de Socket.io |
| Services | `src/services/` | Reglas de negocio (horarios, superposición, cantidades). No conocen `req` ni `res` |
| Repositories | `src/repositories/` | Acceso a datos, sin reglas de negocio |
| DAO | `src/dao/` | Consultas a Mongoose |
| Models | `src/models/` | Esquemas: `service`, `barber`, `booking` |

Los controllers de vistas (`views.controller.js`) usan las mismas capas que los de la API.

## API

### Servicios

| Método | Ruta | Descripción | Códigos |
|--------|------|-------------|---------|
| GET | `/api/services` | Lista con filtros, orden y paginación | 200, 400 |
| GET | `/api/services/:sid` | Servicio por id | 200, 404 |
| POST | `/api/services` | Crea un servicio | 201, 400 |
| PUT | `/api/services/:sid` | Actualiza un servicio (no modifica el id) | 200, 400, 404 |
| DELETE | `/api/services/:sid` | Elimina un servicio | 200, 404 |

#### Filtros, paginación y ordenamiento

| Query param | Valores | Por defecto |
|-------------|---------|-------------|
| `category` | texto (`cabello`, `barba`, `combo`) | todas |
| `available` | `true` o `false` | todos |
| `page` | entero >= 1 | 1 |
| `limit` | entero entre 1 y 50 | 10 |
| `sortBy` | `name`, `price`, `duration`, `category`, `createdAt` | `createdAt` |
| `order` | `asc` o `desc` | `asc` |

```
GET /api/services?category=cabello&available=true
GET /api/services?page=2&limit=2
GET /api/services?sortBy=price&order=desc
```

```json
{
  "status": "success",
  "payload": [ { "_id": "...", "name": "Corte Premium", "price": 13000 } ],
  "total": 4,
  "page": 1,
  "limit": 2,
  "totalPages": 2,
  "hasPrevPage": false,
  "hasNextPage": true
}
```

### Barberos

| Método | Ruta | Descripción | Códigos |
|--------|------|-------------|---------|
| GET | `/api/barbers` | Lista de barberos | 200 |

### Reservas

| Método | Ruta | Descripción | Códigos |
|--------|------|-------------|---------|
| POST | `/api/bookings` | Crea una reserva | 201, 400, 404, 409 |
| GET | `/api/bookings?clientEmail=` | Reservas de un cliente (con servicios completos) | 200, 400 |
| GET | `/api/bookings/availability` | Horarios libres de un barbero en una fecha | 200, 400, 404 |
| GET | `/api/bookings/:bid` | Reserva con servicios y barbero completos (`populate`) | 200, 404 |
| POST | `/api/bookings/:bid/services/:sid` | Agrega un servicio a la reserva | 200, 400, 404, 409 |
| PATCH | `/api/bookings/:bid/status` | Cambia el estado: `pending`, `confirmed` o `cancelled` | 200, 400, 404, 409 |

#### Crear una reserva

```json
POST /api/bookings
{
  "clientName": "Martín Gómez",
  "clientEmail": "martin@mail.com",
  "clientPhone": "11 1234-5678",
  "notes": "Primera vez",
  "date": "2026-12-21",
  "time": "10:00",
  "barberId": "<id del barbero>",
  "serviceId": "<id del servicio>"
}
```

- `clientName`, `clientEmail`, `date` (`YYYY-MM-DD`) y `time` (`HH:MM`) son obligatorios.
- `barberId` y `serviceId` son opcionales. Si se envía `barberId`, se aplican las reglas de horarios.
- La respuesta incluye el `code` de la reserva (ej. `BH-7K2M9`).

#### Reglas de horarios (cuando hay barbero)

- Se atiende de lunes a sábado, en los horarios definidos en `src/config/business.config.js`.
- El turno tiene que terminar antes del cierre y no puede estar en el pasado.
- Un barbero no puede tener dos turnos superpuestos: devuelve `409`.
- Cancelar un turno libera el horario.
- Si se agrega un servicio a una reserva, el turno se alarga y se vuelve a verificar que no pise al siguiente.

#### Consultar horarios libres

```
GET /api/bookings/availability?barberId=<id>&serviceId=<id>&date=2026-12-21
```

```json
{
  "status": "success",
  "payload": {
    "date": "2026-12-21",
    "workingDay": true,
    "duration": 45,
    "slots": [
      { "time": "09:00", "available": true, "reason": null },
      { "time": "10:00", "available": false, "reason": "busy" }
    ]
  }
}
```

#### Consultar una reserva con servicios completos

En la base, la reserva guarda solo referencias (`{ service: ObjectId, quantity }`). Al consultar, `populate` trae los datos completos:

```
GET /api/bookings/<bid>
```

```json
{
  "status": "success",
  "payload": {
    "_id": "...",
    "code": "BH-7K2M9",
    "clientName": "Martín Gómez",
    "clientEmail": "martin@mail.com",
    "date": "2026-12-21",
    "time": "10:00",
    "status": "pending",
    "barber": { "_id": "...", "name": "Lucas", "specialty": "Especialista en fades" },
    "services": [
      {
        "service": {
          "_id": "...",
          "name": "Corte clásico",
          "duration": 45,
          "price": 10000,
          "category": "cabello",
          "available": true
        },
        "quantity": 1
      }
    ]
  }
}
```

### Validaciones (Zod)

Los esquemas están en `src/validators/` y se aplican con `src/middlewares/validate.middleware.js`. Si los datos son inválidos se responde `400` con un mensaje claro y no se consulta la base.

```json
{ "status": "error", "message": "clientEmail no es un email válido; time debe tener formato HH:MM" }
```

| Endpoint | Se valida |
|----------|-----------|
| POST `/api/services` | name, description, category, duration (entero > 0), price (>= 0), available (booleano) |
| PUT `/api/services/:sid` | los mismos campos, opcionales (al menos uno) |
| GET `/api/services` | page, limit, sortBy, order, category, available |
| POST `/api/bookings` | clientName, clientEmail, date, time, status, barberId, serviceId |
| GET `/api/bookings` | clientEmail |
| GET `/api/bookings/availability` | barberId, serviceId, date |
| POST `/api/bookings/:bid/services/:sid` | `bid` y `sid` con formato de id válido |
| PATCH `/api/bookings/:bid/status` | status |

## Tiempo real (Socket.io)

| Evento | Se emite cuando | Efecto en el navegador |
|--------|-----------------|------------------------|
| `slots:changed` | se crea, cancela o modifica una reserva con barbero | el asistente de reserva actualiza los horarios y avisa si el elegido se ocupó |
| `booking:created` | se crea una reserva | el panel agrega la fila |
| `booking:updated` | cambia el estado o los servicios de una reserva | el panel actualiza la fila |
| `service:created` / `service:updated` / `service:deleted` | cambia un servicio | el panel actualiza las tarjetas |

## Estructura

```
src/
  config/        env.config.js, db.config.js, business.config.js
  controllers/   services, barbers, bookings, views
  dao/           services, barbers, bookings
  middlewares/   validate.middleware.js
  models/        service, barber, booking
  repositories/  services, barbers, bookings
  routes/        services, barbers, bookings, views
  services/      services, barbers, bookings
  validators/    services, bookings
  utils/         errors.js, time.js
  views/         layouts/main.handlebars y las páginas del sitio y del panel
  public/        css/, js/, img/
  data/          services.json, barbers.json (datos del seed)
  scripts/       seed.js
  app.js
  server.js
```

## Notas

- Los identificadores son `ObjectId` de MongoDB y se devuelven como `_id`.
- El panel de administración (`/views/...`) no tiene login: la autenticación queda como mejora futura.
- Para adaptar el sitio a otro negocio alcanza con cambiar las variables `BUSINESS_*`, `src/data/*.json`, los logos de `src/public/img/` y los colores de `src/public/css/style.css`.
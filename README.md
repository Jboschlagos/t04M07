# 🏦 CRUD Clientes — Node.js + pg + Query Objects

> Actividad práctica: CRUD parametrizado con respuestas estandarizadas  
> Stack: **Node.js · Express · PostgreSQL · pg · Bootstrap 5**

---

## 📋 Descripción

Servicio REST sobre la tabla `clientes (rut, nombre, edad)` implementado con **consultas parametrizadas usando Query Objects** `{ text, values }` y respuestas JSON estandarizadas con `ok`, `data`, `mensaje` y `rowCount`.

Incluye frontend con formularios separados para crear, modificar, consultar y eliminar, consumiendo la API mediante `fetch`.

---

## 🗂️ Estructura del proyecto

```
├── src/
│   ├── db.js              # Pool de conexión con pg
│   └── routes/
│       └── clientes.js    # Endpoints del CRUD
├── public/
│   ├── index.html         # Frontend
│   ├── style.css          # Estilos (paleta Security)
│   └── app.js             # Lógica fetch del cliente
├── seed.js                # Poblar base de datos con datos de prueba
├── server.js              # Servidor Express principal
├── .env                   # Variables de entorno (no subir a git)
├── .env.example           # Plantilla de variables de entorno
├── .gitignore
└── package.json
```

---

## ⚙️ Instalación y configuración

### 1. Clonar e instalar dependencias

```bash
git clone <url-del-repo>
cd crud-clientes
npm install
```

### 2. Configurar variables de entorno

Copia el archivo de ejemplo y completa tus datos:

```bash
cp .env.example .env
```

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=nombre_tu_base
DB_USER=tu_usuario
DB_PASSWORD=tu_contraseña
PORT=3000
```

### 3. Crear la tabla en PostgreSQL

```sql
CREATE TABLE IF NOT EXISTS clientes (
  rut    VARCHAR(12) PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  edad   INTEGER NOT NULL
);
```

### 4. Poblar con datos de prueba

```bash
node seed.js
```

Esto limpia la tabla e inserta 10 clientes de prueba con edades variadas para testear todos los filtros.

### 5. Iniciar el servidor

```bash
node server.js
```

Servidor disponible en `http://localhost:3000`

---

## 🔌 Endpoints

### GET — Consultas

| Endpoint                                | Descripción                                   |
| --------------------------------------- | --------------------------------------------- |
| `GET /clientes`                         | Lista todos los clientes                      |
| `GET /clientes?rut=<rut>`               | Busca por RUT exacto                          |
| `GET /clientes?edad=<n>`                | Lista por edad exacta                         |
| `GET /clientes?edadMin=<n>&edadMax=<m>` | Lista por rango de edad                       |
| `GET /clientes?nombre=<texto>`          | Busca por nombre completo o prefijo (`ILIKE`) |

### POST — Crear

| Endpoint         | Body                    | Descripción           |
| ---------------- | ----------------------- | --------------------- |
| `POST /clientes` | `{ rut, nombre, edad }` | Crea un nuevo cliente |

### PUT — Modificar

| Endpoint             | Body         | Descripción             |
| -------------------- | ------------ | ----------------------- |
| `PUT /clientes/:rut` | `{ nombre }` | Modifica solo el nombre |

### DELETE — Eliminar

| Endpoint                          | Descripción                                                 |
| --------------------------------- | ----------------------------------------------------------- |
| `DELETE /clientes/:rut`           | Elimina por RUT                                             |
| `DELETE /clientes?edad=<n>`       | Elimina por edad (solo si hay exactamente 1 coincidencia)   |
| `DELETE /clientes?nombre=<texto>` | Elimina por nombre (solo si hay exactamente 1 coincidencia) |

> ⚠️ **Anti-borrado masivo**: los DELETE por `edad` y `nombre` verifican cuántos registros coinciden **antes** de borrar. Si hay más de uno, responden `400` pidiendo refinar el criterio.

---

## 📦 Formato de respuestas

Todas las respuestas siguen un contrato JSON estandarizado:

```json
// Consulta exitosa (GET)
{ "ok": true, "data": [...] }

// Creación exitosa (POST) → HTTP 201
{ "ok": true, "data": { "rut": "...", "nombre": "...", "edad": 30 } }

// Modificación o eliminación exitosa (PUT / DELETE)
{ "ok": true, "rowCount": 1, "mensaje": "Cliente actualizado correctamente" }

// Sin coincidencias o error de validación
{ "ok": false, "mensaje": "Cliente no existe" }
```

### Códigos HTTP utilizados

| Código | Significado                                         |
| ------ | --------------------------------------------------- |
| `200`  | OK                                                  |
| `201`  | Created (POST exitoso)                              |
| `400`  | Bad Request (validación o borrado masivo bloqueado) |
| `404`  | Not Found (sin coincidencias)                       |
| `409`  | Conflict (RUT duplicado)                            |
| `500`  | Internal Server Error                               |

---

## 🔒 Query Objects — Parametrización obligatoria

Todas las consultas usan el formato Query Object de `pg` para prevenir inyección SQL:

```javascript
// ✅ Correcto — Query Object
const { rows } = await pool.query({
  text: "SELECT rut, nombre, edad FROM clientes WHERE rut = $1",
  values: [rut],
});

// ❌ Prohibido — concatenación de strings
const { rows } = await pool.query(
  `SELECT * FROM clientes WHERE rut = '${rut}'`,
);
```

---

## 🌱 Seed — Datos de prueba

El archivo `seed.js` inserta 10 clientes diseñados para cubrir todos los casos de prueba:

| RUT        | Nombre          | Edad |
| ---------- | --------------- | ---- |
| 11111111-1 | Carlos Pérez    | 30   |
| 22222222-2 | María López     | 25   |
| 33333333-3 | Jorge Muñoz     | 42   |
| 44444444-4 | Ana Torres      | 25   |
| 55555555-5 | Luis Soto       | 35   |
| 66666666-6 | Carmen Rojas    | 28   |
| 77777777-7 | Pedro Álvarez   | 30   |
| 88888888-8 | Rosa González   | 22   |
| 99999999-9 | Andrés Castillo | 35   |
| 10101010-1 | Carolina Vega   | 28   |

> Edades repetidas (25, 28, 30, 35) permiten testear el bloqueo de borrado masivo.

---

## 🧰 Tecnologías

![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-336791?style=flat&logo=postgresql&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap_5-7952B3?style=flat&logo=bootstrap&logoColor=white)

---

## 👤 Autor

**Jorge Bosch** — Aprendiz Fullstack Javascript

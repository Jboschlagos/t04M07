# 📓 Manual Personal — CRUD Clientes Node.js + pg

> Referencia personal para reproducir este proyecto desde cero.  
> Enfocado en comandos de terminal y decisiones técnicas clave.

---

## 1. Crear la estructura del proyecto desde terminal

```bash
# Crear carpeta raíz y entrar
mkdir crud-clientes
cd crud-clientes

# Crear subcarpetas
mkdir -p src/routes
mkdir public

# Crear archivos principales vacíos
touch server.js
touch seed.js
touch .env
touch .env.example
touch .gitignore
touch README.md

# Crear archivos del backend
touch src/db.js
touch src/routes/clientes.js

# Crear archivos del frontend
touch public/index.html
touch public/style.css
touch public/app.js
```

Resultado esperado:

```
crud-clientes/
├── src/
│   ├── db.js
│   └── routes/
│       └── clientes.js
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── server.js
├── seed.js
├── .env
├── .env.example
├── .gitignore
└── README.md
```

---

## 2. Inicializar Node y instalar dependencias

```bash
# Inicializar package.json (el flag -y acepta todo por defecto)
npm init -y

# Instalar dependencias de producción
npm install express pg dotenv

# Verificar que se creó node_modules y package-lock.json
ls
```

---

## 3. Configurar .gitignore antes del primer commit

```gitignore
node_modules/
.env
*.log
npm-debug.log*
.DS_Store
Thumbs.db
.vscode/
.idea/
```

---

## 4. Configurar variables de entorno

**`.env`** (nunca subir a git):

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=nombre_tu_base
DB_USER=tu_usuario
DB_PASSWORD=tu_contraseña
PORT=3000
```

**`.env.example`** (sí subir a git, con valores vacíos):

```env
DB_HOST=
DB_PORT=
DB_NAME=
DB_USER=
DB_PASSWORD=
PORT=
```

---

## 5. Crear la tabla en PostgreSQL

```bash
# Conectarse a PostgreSQL
psql -U tu_usuario -d nombre_tu_base
```

```sql
-- Crear la tabla si no existe
CREATE TABLE IF NOT EXISTS clientes (
  rut    VARCHAR(12) PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  edad   INTEGER NOT NULL
);

-- Verificar que se creó
\dt

-- Salir
\q
```

---

## 6. Configurar el pool de conexión — `src/db.js`

```javascript
require("dotenv").config();
const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

module.exports = pool;
```

> 💡 El `Pool` mantiene múltiples conexiones reutilizables.  
> Se importa con `require('./src/db')` desde cualquier parte del proyecto.

---

## 7. Configurar el servidor — `server.js`

```javascript
require("dotenv").config();
const express = require("express");
const app = express();

// Middleware para parsear JSON en el body
app.use(express.json());

// Servir archivos estáticos del frontend
app.use(express.static("public"));

// Montar el router de clientes
const clientesRouter = require("./src/routes/clientes");
app.use("/clientes", clientesRouter);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
```

---

## 8. Estructura de un endpoint — `src/routes/clientes.js`

```javascript
const express = require("express");
const router = express.Router();
const pool = require("../db");

// GET /clientes → todos los registros
router.get("/", async (req, res) => {
  try {
    const { rows } = await pool.query({
      text: "SELECT rut, nombre, edad FROM clientes ORDER BY nombre",
      values: [],
    });
    res.status(200).json({ ok: true, data: rows });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: "Error interno del servidor" });
  }
});

module.exports = router;
```

---

## 9. Query Objects — la forma correcta con pg

La actividad exige usar Query Objects en lugar de pasar SQL y valores separados:

```javascript
// ❌ No usar — aunque funciona, no es Query Object
pool.query("SELECT * FROM clientes WHERE rut = $1", [rut]);

// ✅ Usar siempre — Query Object
pool.query({
  text: "SELECT * FROM clientes WHERE rut = $1",
  values: [rut],
});
```

> 💡 La diferencia es semántica y de buenas prácticas: el Query Object agrupa  
> texto y valores como una unidad cohesiva y reutilizable.

---

## 10. Formato de respuestas estandarizado

Todas las respuestas siguen este contrato:

```javascript
// Consulta exitosa (GET)
res.status(200).json({ ok: true, data: rows });

// Creación exitosa (POST)
res.status(201).json({ ok: true, data: rows[0] });

// Modificación o eliminación exitosa (PUT / DELETE)
res.status(200).json({ ok: true, rowCount, mensaje: "Operación correcta" });

// Error de validación o sin coincidencias
res.status(400).json({ ok: false, mensaje: "Descripción del error" });
res.status(404).json({ ok: false, mensaje: "No encontrado" });
res.status(409).json({ ok: false, mensaje: "RUT duplicado" });
res.status(500).json({ ok: false, mensaje: "Error interno del servidor" });
```

---

## 11. Lógica anti-borrado masivo (DELETE por edad y nombre)

El DELETE por `edad` o `nombre` tiene dos pasos:

```javascript
// Paso 1: consultar cuántos hay ANTES de borrar
const { rows } = await pool.query({
  text:   'SELECT rut, nombre FROM clientes WHERE edad = $1',
  values: [Number(edad)]
});

// Paso 2: evaluar
if (rows.length === 0) → 404 no encontrado
if (rows.length > 1)  → 400 pedir criterio más específico
if (rows.length === 1) → borrar con seguridad
```

> 💡 Concepto clave: nunca borrar primero y preguntar después.  
> Verificar primero protege contra eliminaciones masivas accidentales.

---

## 12. Poblar la base de datos con el seed

```bash
node seed.js
```

El seed limpia la tabla e inserta 10 clientes con edades repetidas  
para poder testear el bloqueo de borrado masivo (edades 25, 28, 30 y 35).

---

## 13. Iniciar el servidor

```bash
node server.js
# → Servidor corriendo en http://localhost:3000
```

---

## 14. Probar con Thunder Client

| Operación           | Método | URL ejemplo                                                |
| ------------------- | ------ | ---------------------------------------------------------- |
| Todos               | GET    | `http://localhost:3000/clientes`                           |
| Por RUT             | GET    | `http://localhost:3000/clientes?rut=11111111-1`            |
| Por edad            | GET    | `http://localhost:3000/clientes?edad=30`                   |
| Por rango           | GET    | `http://localhost:3000/clientes?edadMin=25&edadMax=35`     |
| Por nombre          | GET    | `http://localhost:3000/clientes?nombre=Car`                |
| Crear               | POST   | `http://localhost:3000/clientes` + body JSON               |
| Modificar           | PUT    | `http://localhost:3000/clientes/11111111-1` + body JSON    |
| Eliminar por RUT    | DELETE | `http://localhost:3000/clientes/11111111-1`                |
| Eliminar por edad   | DELETE | `http://localhost:3000/clientes?edad=22`                   |
| Eliminar por nombre | DELETE | `http://localhost:3000/clientes?nombre=Jorge%20Mu%C3%B1oz` |

> ⚠️ Nombres con espacios o caracteres especiales (ñ, tildes) deben ir  
> codificados en la URL. Usar la pestaña **Query** de Thunder Client  
> para que lo haga automáticamente.

---

## 15. Subir a GitHub

```bash
# Inicializar repositorio
git init

# Verificar que .gitignore está correcto antes de agregar
cat .gitignore

# Agregar todo
git add .

# Primer commit
git commit -m "feat: CRUD clientes con Query Objects y respuestas estandarizadas"

# Conectar con repositorio remoto y subir
git remote add origin <url-del-repo>
git branch -M main
git push -u origin main
```

---

## 16. Conceptos clave del proyecto

| Concepto               | Qué es                                                       |
| ---------------------- | ------------------------------------------------------------ |
| `Pool`                 | Grupo de conexiones reutilizables a PostgreSQL               |
| Query Object           | `{ text, values }` — forma de parametrizar consultas en `pg` |
| `$1, $2...`            | Placeholders de pg para valores parametrizados               |
| `ILIKE`                | Like insensible a mayúsculas en PostgreSQL                   |
| `RETURNING *`          | Retorna la fila afectada después de INSERT/UPDATE/DELETE     |
| `rowCount`             | Cantidad de filas afectadas, devuelta por `pool.query()`     |
| `encodeURIComponent()` | Codifica caracteres especiales para URLs seguras             |
| `.env`                 | Archivo de variables de entorno, nunca subir a git           |
| `dotenv`               | Librería que carga el `.env` en `process.env`                |

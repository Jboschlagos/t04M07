const express = require("express");
const router = express.Router();

// Importa el pool de conexiones que creamos en db.js
const pool = require("../db");
router.get("/", async (req, res) => {
  const { rut, edad, edadMin, edadMax, nombre } = req.query;

  try {
    if (rut) {
      const { rows } = await pool.query({
        text: "SELECT rut, nombre, edad FROM clientes WHERE rut = $1",
        values: [rut],
      });
      if (rows.length === 0) {
        return res
          .status(404)
          .json({ ok: false, mensaje: "Cliente no existe" });
      }
      return res.status(200).json({ ok: true, data: rows });
    }

    if (edad) {
      const { rows } = await pool.query({
        text: "SELECT rut, nombre, edad FROM clientes WHERE edad = $1 ORDER BY nombre",
        values: [Number(edad)],
      });
      if (rows.length === 0) {
        return res.status(404).json({
          ok: false,
          mensaje: "No hay clientes que cumplan con el criterio",
        });
      }
      return res.status(200).json({ ok: true, data: rows });
    }

    if (edadMin && edadMax) {
      const { rows } = await pool.query({
        text: "SELECT rut, nombre, edad FROM clientes WHERE edad BETWEEN $1 AND $2 ORDER BY nombre",
        values: [Number(edadMin), Number(edadMax)],
      });
      if (rows.length === 0) {
        return res.status(404).json({
          ok: false,
          mensaje: "No hay clientes que cumplan con el criterio",
        });
      }
      return res.status(200).json({ ok: true, data: rows });
    }

    if (nombre) {
      const { rows } = await pool.query({
        text: "SELECT rut, nombre, edad FROM clientes WHERE nombre ILIKE $1 ORDER BY nombre",
        values: [nombre + "%"],
      });
      if (rows.length === 0) {
        return res.status(404).json({
          ok: false,
          mensaje: "No hay clientes que cumplan con el criterio",
        });
      }
      return res.status(200).json({ ok: true, data: rows });
    }

    // Sin filtros → todos
    const { rows } = await pool.query({
      text: "SELECT rut, nombre, edad FROM clientes ORDER BY nombre",
      values: [],
    });
    return res.status(200).json({ ok: true, data: rows });
  } catch (error) {
    console.error("Error en GET /clientes:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error interno del servidor" });
  }
});

router.post("/", async (req, res) => {
  const { rut, nombre, edad } = req.body;

  if (!rut || !nombre || !edad) {
    return res
      .status(400)
      .json({ ok: false, mensaje: "rut, nombre y edad son obligatorios" });
  }

  if (!Number.isInteger(Number(edad)) || Number(edad) <= 0) {
    return res
      .status(400)
      .json({ ok: false, mensaje: "edad debe ser un número entero positivo" });
  }

  try {
    const { rows } = await pool.query({
      text: "INSERT INTO clientes (rut, nombre, edad) VALUES ($1, $2, $3) RETURNING *",
      values: [rut, nombre, Number(edad)],
    });

    return res.status(201).json({ ok: true, data: rows[0] });
  } catch (error) {
    if (error.code === "23505") {
      return res
        .status(409)
        .json({ ok: false, mensaje: `El rut ${rut} ya existe` });
    }
    console.error("Error en POST /clientes:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error interno del servidor" });
  }
});

router.delete("/", async (req, res) => {
  const { edad, nombre } = req.query;

  try {
    if (edad) {
      const { rows } = await pool.query({
        text: "SELECT rut, nombre FROM clientes WHERE edad = $1",
        values: [Number(edad)],
      });

      if (rows.length === 0) {
        return res
          .status(404)
          .json({
            ok: false,
            mensaje: "No hay clientes que cumplan con el criterio",
          });
      }
      if (rows.length > 1) {
        return res
          .status(400)
          .json({
            ok: false,
            mensaje: "Hay más de un cliente con esa edad, refine el criterio",
          });
      }

      const { rowCount } = await pool.query({
        text: "DELETE FROM clientes WHERE edad = $1",
        values: [Number(edad)],
      });
      return res
        .status(200)
        .json({
          ok: true,
          rowCount,
          mensaje: `Cliente ${rows[0].nombre} eliminado correctamente`,
        });
    }

    if (nombre) {
      const { rows } = await pool.query({
        text: "SELECT rut, nombre FROM clientes WHERE nombre ILIKE $1",
        values: [nombre + "%"],
      });

      if (rows.length === 0) {
        return res
          .status(404)
          .json({
            ok: false,
            mensaje: "No hay clientes que cumplan con el criterio",
          });
      }
      if (rows.length > 1) {
        return res
          .status(400)
          .json({
            ok: false,
            mensaje: "Hay más de un cliente con ese nombre, refine el criterio",
          });
      }

      const { rowCount } = await pool.query({
        text: "DELETE FROM clientes WHERE nombre ILIKE $1",
        values: [nombre + "%"],
      });
      return res
        .status(200)
        .json({
          ok: true,
          rowCount,
          mensaje: `Cliente ${rows[0].nombre} eliminado correctamente`,
        });
    }

    return res
      .status(400)
      .json({ ok: false, mensaje: "Debe indicar un criterio de eliminación" });
  } catch (error) {
    console.error("Error en DELETE /clientes:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error interno del servidor" });
  }
});

router.delete("/:rut", async (req, res) => {
  const { rut } = req.params;

  try {
    const { rows, rowCount } = await pool.query({
      text: "DELETE FROM clientes WHERE rut = $1 RETURNING *",
      values: [rut],
    });

    if (rows.length === 0) {
      return res
        .status(404)
        .json({ ok: false, mensaje: `Cliente con rut ${rut} no encontrado` });
    }

    res
      .status(200)
      .json({ ok: true, rowCount, mensaje: "Cliente eliminado correctamente" });
  } catch (error) {
    console.error("Error en DELETE /clientes/:rut:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error interno del servidor" });
  }
});

router.put("/:rut", async (req, res) => {
  const { rut } = req.params;
  const { nombre } = req.body;

  if (!nombre) {
    return res
      .status(400)
      .json({ ok: false, mensaje: "El campo nombre es obligatorio" });
  }

  try {
    const { rows, rowCount } = await pool.query({
      text: "UPDATE clientes SET nombre = $1 WHERE rut = $2 RETURNING *",
      values: [nombre, rut],
    });

    if (rows.length === 0) {
      return res
        .status(404)
        .json({ ok: false, mensaje: `Cliente con rut ${rut} no encontrado` });
    }

    res
      .status(200)
      .json({
        ok: true,
        rowCount,
        mensaje: "Cliente actualizado correctamente",
      });
  } catch (error) {
    console.error("Error en PUT /clientes:", error.message);
    res.status(500).json({ ok: false, mensaje: "Error interno del servidor" });
  }
});

module.exports = router;

/* 
## Conceptos importantes de este código

`async / await` es la forma moderna de manejar operaciones que toman tiempo, como consultar una base de datos. Sin esto, el servidor se quedaría esperando la respuesta de PostgreSQL sin poder atender otras peticiones.

Sin async / await Con async / await
──────────────────────────────────────────
El servidor se bloquea   El servidor sigue
esperando la consulta    atendiendo mientras
                        espera la consulta
    

`try / catch` captura cualquier error que ocurra dentro del bloque. Es como un arnés de seguridad: si algo falla, el servidor responde con un mensaje controlado en lugar de caerse.

`{ rows }` es desestructuración.La librería `pg` devuelve un objeto con varias propiedades, pero a nosotros solo nos interesa `rows` que contiene los registros de la consulta.

---

## Prueba el endpoint

Guarda con ** Ctrl + S ** y abre el navegador en:
```
http://localhost:3000/clientes */

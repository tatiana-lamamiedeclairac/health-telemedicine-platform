
var express = require("express"); // npm i express  npm i mysql. 
var app = express();  
app.use(express.json()); 

var mysql = require("mysql");
var database = { // conexión a XAMPP 
  host: "localhost",
  user: "root",
  password: "",
  database: "camino",
  port: 3306
};

var conexion = mysql.createConnection(database); 
console.log("Conectando con la base de datos...");
conexion.connect(function (err) {
  if (err) {
    console.log("Se ha producido un error al conectar a la base de datos", err);
    process.exit();// sale si no se conecta
  } else {
    console.log("Base de datos conectada correctamente");
  }
});

// estaticamente el cliente en la ruta http://localhost:3000/appCliente.
app.use("/appCliente", express.static("cliente_rest"));


const jwt = require("jsonwebtoken");

const JWT_SECRET = "supersecreto-telemedicina";
const JWT_EXPIRES_IN = "2h"; // o "1d"


function autenticarJWT(req, res, next) {
  const hdr = req.headers.authorization || "";
  const [scheme, token] = hdr.split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Token requerido" });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload; // { sub: idSanitario, rol: "sanitario", iat, exp }
    next();
  } catch (e) {
    return res.status(401).json({ error: "Token inválido o caducado" });
  }
}



/**
 * Endpoint de autenticación de sanitarios.
 * Valida credenciales en base de datos y devuelve un JWT si son correctas.
 */
app.post("/api/sanitarios/login", function (req, res) {
  var login = req.body.login;
  var password = req.body.password;
  if (!login || !password) {
    return res.status(400).json({ error: "Faltan datos" });
  }

  var sql = "SELECT id FROM sanitarios WHERE username = ? AND password = ? LIMIT 1";
  conexion.query(sql, [login, password], function (err, rows) {
    if (err) return res.status(500).json({ error: "Error en la consulta" });
    if (rows.length !== 1) return res.status(401).json({ error: "Credenciales incorrectas" });

    const id = rows[0].id;
    const token = jwt.sign({ sub: id, rol: "sanitario" }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    return res.status(200).json({ id, token, mensaje: "Login exitoso" });
  });
});



/**
 * Endpoint de registro de sanitarios.
 * Inserta un nuevo usuario en la base de datos y devuelve el objeto creado.
 */
app.post("/api/sanitarios", function (req, res) {

  var nombre = req.body.nombre || null;
  var apellidos = req.body.apellidos || null;
  var login = req.body.login || null;
  var password = req.body.password || null;

  if (!nombre || !apellidos || !login || !password) {
    return res.status(400).json({ error: "Faltan datos" });
  }

  var sql = "INSERT INTO sanitarios (nombre, apellidos, username, password) VALUES (?, ?, ?, ?)";

  conexion.query(sql, [nombre, apellidos, login, password], function (err, result) {

    if (err) {
      return res.status(500).json({ error: "Error al insertar" });
    }

    var usuario = {
      id: result.insertId,
      nombre: nombre,
      apellidos: apellidos,
      login: login
    };

    return res.status(201).json({
      mensaje: "Usuario añadido correctamente",
      usuario: usuario
    });
  });
});



/**
 * Obtiene los datos públicos de un sanitario por su ID.
 */
app.get("/api/sanitarios/:id", function (req, res) {
  var id = parseInt(req.params.id); 
  var sql = "SELECT id, nombre,apellidos, username AS login FROM sanitarios WHERE id = ? LIMIT 1";
  conexion.query(sql, [id], function (err, rows) {
    if (err) {
      console.error("Error obteniendo sanitario:", err);
      return res.status(500).json({ error: "Error en la consulta" });
    }
    if (rows.length === 1) {
      return res.status(200).json(rows[0]);
    } else {
      return res.status(404).json({ error: "Sanitario no encontrado" });
    }
  });
});



/**
 * Obtiene la lista completa de rutas disponibles.
 */
app.get("/api/rutas", function (req, res) { 
  conexion.query("SELECT id, nombre, distancia FROM rutas ORDER BY id", function (err, rows) {
    if (err) {
      console.error("Error listando rutas:", err);
      return res.status(500).json({ error: "Error en la consulta" });
    }
    return res.status(200).json(rows); 
  });
}); 



/**
 * Obtiene las etapas asociadas a una ruta concreta,
 * ordenadas según su orden dentro de la ruta.
 */
app.get("/api/rutas/:id/etapas", function (req, res) {
  var idRuta = parseInt(req.params.id);
  var sql = `
    SELECT id, ruta_id, orden, origen, destino, dificultad, desnivel, distancia
    FROM etapas
    WHERE ruta_id = ?
    ORDER BY orden
  `;
  conexion.query(sql, [idRuta], function (err, rows) {
    if (err) {
      console.error("Error listando etapas:", err);
      return res.status(500).json({ error: "Error en la consulta" });
    }
    // 
    var etapas = rows.map(e => ({ 
      id: e.id,
      ruta: e.ruta_id,
      orden: e.orden,
      origen: e.origen,
      destino: e.destino,
      dificultad: e.dificultad,
      desnivel: e.desnivel,
      distancia: e.distancia
    }));
    return res.status(200).json(etapas);
  });
});


/**
 * Lista los viajes activos (sin fecha de finalización),
 * permitiendo filtrar opcionalmente por ruta.
 */
app.get("/api/viajes-activos", function (req, res) {
  var idRuta = parseInt(req.query.ruta); // puede venir vacío => todas
  var params = [];
  var where = "  fecha_fin IS NULL "; 
  if (!isNaN(idRuta)) { 
    where += " AND ruta_id = ? ";
    params.push(idRuta);
  }
  var sql = `
    SELECT id, peregrino_id, ruta_id, etapa_origen, etapa_destino, fecha_inicio, fecha_fin
    FROM viajes
    WHERE ${where}
    ORDER BY id
  `; 
  conexion.query(sql, params, function (err, rows) {
    if (err) {
      console.error("Error listando viajes activos:", err);
      return res.status(500).json({ error: "Error en la consulta" });
    }
    
    var lista = rows.map(v => ({
      id: v.id,
      peregrino: v.peregrino_id, 
      ruta: v.ruta_id,
      etapa_origen: v.etapa_origen,
      etapa_destino: v.etapa_destino,
      fecha_inicio: v.fecha_inicio,
      fecha_fin: v.fecha_fin,
    
    }));
    return res.status(200).json(lista);
  });  
});


/**
 * Obtiene los datos públicos de un peregrino por su ID.
 */
app.get("/api/peregrinos/:id", function (req, res) {
  var id = parseInt(req.params.id);
  var sql = "SELECT id, nombre, apellidos, fecha_nacimiento, genero, altura, peso FROM peregrinos WHERE id = ? LIMIT 1";
  conexion.query(sql, [id], function (err, rows) {
    if (err) {
      console.error("Error obteniendo peregrino:", err);
      return res.status(500).json({ error: "Error en la consulta" });
    }
    if (rows.length === 1) {
      return res.status(200).json(rows[0]);
    } else {
      return res.status(404).json({ error: "Peregrino no encontrado" });
    }
  });
});



/**
 * Obtiene los datos básicos de una ruta por su ID.
 */

app.get("/api/rutas/:id", function (req, res) {
  var id = parseInt(req.params.id);
  var sql = "SELECT id, nombre, distancia FROM rutas WHERE id = ? LIMIT 1";
  conexion.query(sql, [id], function (err, rows) {
    if (err) {
      console.error("Error obteniendo ruta:", err);
      return res.status(500).json({ error: "Error en la consulta" });
    }
    if (rows.length === 1) return res.status(200).json(rows[0]);
    return res.status(404).json({ error: "Ruta no encontrada" });
  });
});



/**
 * Obtiene el detalle completo de un viaje concreto por su ID.
 */
app.get("/api/viajes/:id", function (req, res) {
  var id = parseInt(req.params.id);
  var sql = `
    SELECT id, peregrino_id, ruta_id, etapa_origen, etapa_destino, fecha_inicio, fecha_fin
    FROM viajes
    WHERE id = ? LIMIT 1
  `;
  conexion.query(sql, [id], function (err, rows) {
    if (err) {
      console.error("Error obteniendo viaje:", err);
      return res.status(500).json({ error: "Error en la consulta" });
    }
    if (rows.length === 1) { 
      var v = rows[0];
      return res.status(200).json({
        id: v.id,
        peregrino: v.peregrino_id, 
        ruta: v.ruta_id, 
        etapa_origen: v.etapa_origen,
        etapa_destino: v.etapa_destino,
        fecha_inicio: v.fecha_inicio,
        fecha_fin: v.fecha_fin,
        
      });
    }
    return res.status(404).json({ error: "Viaje no encontrado" });
  });
});



/**
 * Actualiza de forma parcial los datos de un sanitario por su ID
 * y devuelve el objeto actualizado (sin incluir la contraseña).
 */
app.put("/api/sanitarios/:id", function (req, res) {
  var id = parseInt(req.params.id);

  var updates = {}; 
  if (req.body.nombre !== undefined) updates.nombre = req.body.nombre;
  if (req.body.login !== undefined) updates.username = req.body.login;
  if (req.body.password !== undefined) updates.password = req.body.password;
  if (req.body.apellidos !== undefined) updates.apellidos = req.body.apellidos;
  

  if (Object.keys(updates).length === 0) { 
    return res.status(400).json({ error: "No hay campos para actualizar" });
  }

  conexion.query("UPDATE sanitarios SET ? WHERE id = ?", [updates, id], function (err, result) {
    if (err) {
      console.error("Error actualizando sanitario:", err);
      return res.status(500).json({ error: "Error al actualizar" });
    }
    if (result.affectedRows === 0) { 
      return res.status(404).json({ error: "Sanitario no encontrado" });
    }

    conexion.query("SELECT id, nombre, apellidos, username AS login FROM sanitarios WHERE id = ? LIMIT 1", [id], function (err2, rows) {
      if (err2) {                               
        console.error("Error leyendo sanitario actualizado:", err2);
        return res.status(500).json({ error: "Error en la consulta" });
      }
         
      return res.status(200).json(rows[0]);
    });
  });
});



/**
 * Crea un nuevo mensaje asociado a un viaje concreto.
 * Inserta el mensaje en base de datos con referencia al sanitario y etapa.
 */
app.post("/api/viajes/:id/mensaje", function (req, res) { 
  var idViaje = parseInt(req.params.id);
  var sanitario = req.body.sanitario || null; 
  var texto = req.body.texto || null;
  var etapa = req.body.etapa || null;

  if (!idViaje || !sanitario || !texto) {
    return res.status(400).json({ error: "Faltan datos" });
  }

  var sql = "INSERT INTO mensajes (sanitario_id, viaje_id, texto, fecha, etapa) VALUES (?, ?, ?, NOW(), ?)";
  conexion.query(sql, [sanitario, idViaje, texto, etapa], function (err, result) {
    if (err) {
      console.error("Error insertando mensaje:", err);
      return res.status(500).json({ error: "Error al insertar" });
    }
    var nuevoMensaje = {
      id: result.insertId, // autoincremental
      sanitario: sanitario,
      peregrino: null,
      viaje: idViaje,
      texto: texto,
      fecha: new Date(),
      etapa: etapa
    };
    return res.status(201).json(nuevoMensaje);
  });
});



/**
 * Obtiene las jornadas asociadas a un viaje concreto,
 * ordenadas por fecha de inicio y etapa.
 */
app.get("/api/viajes/:id/jornadas", function (req, res) {
  var id = parseInt(req.params.id);
  var sql = "SELECT viaje_id, etapa, fecha_inicio, fecha_fin FROM jornadas WHERE viaje_id = ? ORDER BY fecha_inicio, etapa";
  conexion.query(sql, [id], function (err, rows) {
    if (err) {
      console.error("Error listando jornadas:", err);
      return res.status(500).json({ error: "Error en la consulta" });
    }
    // Mapear a los nombres que usa tu cliente
    var out = rows.map(j => ({
      viaje: j.viaje_id,
      etapa: j.etapa,
      fecha_inicio: j.fecha_inicio,
      fecha_fin: j.fecha_fin
    }));
    return res.status(200).json(out);
  });
});



/**
 * Elimina un mensaje por su identificador.
 */
app.delete("/api/mensajes/:id", function (req, res) {
  var id = parseInt(req.params.id);
  conexion.query("DELETE FROM mensajes WHERE id = ?", [id], function (err, result) {
    if (err) {
      console.error("Error borrando mensaje:", err);
      return res.status(500).json({ error: "Error al borrar" });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Error. No se ha podido borrar el mensaje." });
    }
    return res.status(200).json({ message: "El mensaje ha sido borrado" });
  });
});


/**
 * Obtiene los mensajes de un viaje ordenados por fecha.
 */
app.get("/api/viajes/:id/mensajes", function (req, res) {
  var id = parseInt(req.params.id);
  var sql = "SELECT id, sanitario_id, viaje_id, texto, fecha, etapa FROM mensajes WHERE viaje_id = ? ORDER BY fecha";
  conexion.query(sql, [id], function (err, rows) {
    if (err) {
      console.error("Error listando mensajes:", err);
      return res.status(500).json({ error: "Error en la consulta" });
    }
    if (rows.length === 0) {
      return res.status(404).json({ error: "No se encontraron mensajes para este viaje" });
    }
    var mensajes = rows.map(m => ({
      id: m.id,
      sanitario: m.sanitario_id,
      peregrino: null,     
      viaje: m.viaje_id,
      texto: m.texto,
      fecha: m.fecha,
      etapa: m.etapa
    }));
    return res.status(200).json(mensajes);
  });
});



app.get("/api/grupos/ruta/:nombreruta", function (req, res) {
    const nombreRuta = req.params.nombreruta;
    if (!nombreRuta) {
      return res.status(400).json("Nombre de ruta no válido");
    }
    const sql = "SELECT id FROM rutas WHERE nombre = ?";
    conexion.query(sql, [nombreRuta], function (err, filas) {
      if (err) {
        console.error("Error al consultar provincia:", err);
        return res.status(500).json("Error al realizar la consulta");
      }
      const idRuta = filas[0].id;
      const sql2 = "SELECT id, nombre, ruta FROM grupos WHERE ruta = ?";
      conexion.query(sql2, [idRuta], function (err2, filas2) {
        if (err2) {
          console.error("Error al consultar rutas:", err2);
          return res.status(500).json("Error al realizar la consulta");
        }
        if (filas2.length === 0) {
          return res.status(404).json("No se encontraron grupos");
        }
        res.status(200).json(filas2);
    });
  });
})


app.get("/api/grupos/:nombregrupo", function (req, res) {
    const nombreGrupo = req.params.nombregrupo;
    if (!nombreGrupo) {
      return res.status(400).json("Nombre de ruta no válido");
    }
    const sql = "SELECT id FROM grupos WHERE nombre = ?";
    conexion.query(sql, [nombreGrupo], function (err, filas) {
      if (err) {
        console.error("Error al consultar grupo:", err);
        return res.status(500).json("Error al realizar la consulta");
      }
      const idGrupo = filas[0].id;
      const sql2 = "SELECT nombre FROM peregrinos WHERE grupo = ?";
      conexion.query(sql2, [idGrupo], function (err2, filas2) {
        if (err2) {
          console.error("Error al consultar grupos:", err2);
          return res.status(500).json("Error al realizar la consulta");
        }
        if (filas2.length === 0) {
          return res.status(404).json("No se encontraron peregrinos");
        }
        res.status(200).json(filas2);
    });
  });
})

// --- Arranque ---
app.listen(3000, function () {
  console.log("Servidor corriendo en puerto 3000");
});


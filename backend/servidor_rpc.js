// servidor_rpc.js — RPC sobre MySQL (XAMPP/phpMyAdmin)

var rpc = require("./rpc.js");
rpc.debug = true;

var servidor = rpc.server();
var app = servidor.createApp("gestion_peregrinos");

var mysql = require("mysql");
var database = {
  host: "localhost",
  user: "root",
  password: "",
  database: "camino",
  port: 3306
};

var conexion = mysql.createConnection(database);
console.log("[RPC] Conectando MySQL...");
conexion.connect(function (err) {
  if (err) {
    console.error("[RPC] Error conectando MySQL:", err);
    process.exit(1);
  } else {
    console.log("[RPC] Conectado a MySQL (camino)!");
  }
});

// ------------------ FUNCIONES RPC ------------------

/** Obtiene la lista completa de rutas disponibles. */
function obtenerRutas(callback) {
  var sql = "SELECT id, nombre, distancia FROM rutas ORDER BY id";
  conexion.query(sql, [], function (err, rows) {
    if (err) {
      console.log("Error en obtener rutas", err)
      return callback(null);
    }

    callback(rows.map(r => ({
      id: r.id,
      nombre: r.nombre,
      distancia: r.distancia
    })));
  });
}
app.registerAsync(obtenerRutas);


/** Devuelve las etapas de una ruta ordenadas por su orden. */
function obtenerEtapas(idRuta, callback) {
  var sql = "SELECT id, ruta_id, orden, origen, destino, dificultad, desnivel, distancia FROM etapas WHERE ruta_id = ? ORDER BY orden";
  conexion.query(sql, [parseInt(idRuta)], function (err, rows) {
    if (err) {
      console.log("Error en obtener etapas", err)
      return callback(null);
    }
    callback(rows.map(e => ({
      id: e.id,
      ruta: e.ruta_id,
      orden: e.orden,
      origen: e.origen,
      destino: e.destino,
      dificultad: e.dificultad,
      desnivel: e.desnivel,
      distancia: e.distancia
    })));
  });
}
app.registerAsync(obtenerEtapas);


/** Valida un código de acceso y devuelve el ID del peregrino si existe. */
function loginPeregrino(codigoAcceso, callback) {
  if (!codigoAcceso) {
    //console.log("Error en login peregrino, no se ha pasado codigo acceso", err);
    return callback(null);
  }
  var sql = "SELECT id FROM peregrinos WHERE codigo_acceso = ? LIMIT 1";
  conexion.query(sql, [codigoAcceso], function (err, rows) {
    if (err) {
      console.log("Error en login peregrino", err);
      return callback(null);
    }
    if (rows.length === 1) {
      return callback(rows[0].id);
    } else {
      console.log("Error en login peregrino", err)
      return callback(null);
    }
  });
}
app.registerAsync(loginPeregrino);


/** Crea un peregrino si no existe previamente (según su código de acceso). */
function crearPeregrino(p, callback) {
  if (!p || !p.codigo_acceso) return callback(null);

  var sql = "SELECT id FROM peregrinos WHERE codigo_acceso = ? LIMIT 1";
  conexion.query(check, [p.codigo_acceso], function (err, rows) {
    if (err) {
      console.log("Error en crear peregrino", err)
      return callback(null);
    } 
    
    if (rows.length > 0) {
      return callback(null);
    }

    var sql = `
      INSERT INTO peregrinos (nombre, apellidos, fecha_nacimiento, genero, altura, peso, codigo_acceso)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    conexion.query(sql, [
      p.nombre || "",
      p.apellidos || "",
      p.fecha_nacimiento || null,
      p.genero || "H",
      p.altura || 0,
      p.peso || 0,
      p.codigo_acceso
    ], function (err2, result) {
      if (err2){
        console.log("Error en crear peregrino", err)
        return callback(null);
      } 
      callback(result.insertId);
    });
  });
}
app.registerAsync(crearPeregrino);

/** Actualiza parcialmente los datos de un peregrino por su ID. */
function actualizarPeregrino(id, datos, callback) {
  var updates = {};
  ["nombre", "apellidos", "fecha_nacimiento", "genero", "altura", "peso", "codigo_acceso"].forEach(k => {
    if (datos[k] !== undefined) updates[k] = datos[k];
  });
  if (Object.keys(updates).length === 0){
    return callback(false);
  } 

  conexion.query("UPDATE peregrinos SET ? WHERE id = ?", [updates, parseInt(id)], function (err, result) {
    if (err) {
      console.log("Error en actualizar peregrino", err)
      return callback(null);
    }
    callback(result.affectedRows > 0);
  });
}
app.registerAsync(actualizarPeregrino);

/** Obtiene los datos públicos de un peregrino por su ID. */
function obtenerPeregrino(id, callback) {
  var sql = "SELECT id, nombre, apellidos, fecha_nacimiento, genero, altura, peso FROM peregrinos WHERE id = ? LIMIT 1";
  conexion.query(sql, [parseInt(id)], function (err, rows) {
    if (err) {
      console.log("Error en obtener peregrino", err)
      return callback(null);
    }
    if (rows.length === 1) {
      return callback(rows[0]);
    } else {
      return callback(null);
    }

  });
}
app.registerAsync(obtenerPeregrino);

/** Obtiene los datos públicos de un sanitario por su ID. */
function obtenerSanitario(id, callback) {
  var sql = "SELECT id, nombre, apellidos, username AS login FROM sanitarios WHERE id = ? LIMIT 1";
  conexion.query(sql, [parseInt(id)], function (err, rows) {
    if (err){
      console.log("Error en obtener sanitario", err);
      return callback(null);
    } 
    if (rows.length === 1) {
      return callback(rows[0]);
    } else {
      return callback(null);
    }

  });
}
app.registerAsync(obtenerSanitario);

/** Lista los viajes asociados a un peregrino. */
function obtenerViajes(idPeregrino, callback) {
  var sql = "SELECT * FROM viajes WHERE peregrino_id = ? ORDER BY id";
  conexion.query(sql, [parseInt(idPeregrino)], function (err, rows) {
    if (err){
      console.log("Error en obtener viaje", err)
      return callback(null);
    } 
    callback(rows.map(v => ({
      id: v.id,
      peregrino: v.peregrino_id,
      ruta: v.ruta_id,
      etapa_origen: v.etapa_origen,
      etapa_destino: v.etapa_destino,
      fecha_inicio: v.fecha_inicio,
      fecha_fin: v.fecha_fin
    })));
  });
}
app.registerAsync(obtenerViajes);


/** Obtiene el detalle de un viaje por su ID. */
function obtenerViaje(id, callback) {
  var sql = "SELECT * FROM viajes WHERE id = ? LIMIT 1";
  conexion.query(sql, [parseInt(id)], function (err, rows) {
    if (err){
      console.log("Error en obtener viaje", err);
      return callback(null);
    } 
    if (rows.length === 0){
      return callback(null);
    } 
    var v = rows[0];
    callback({
      id: v.id,
      peregrino: v.peregrino_id,
      ruta: v.ruta_id,
      etapa_origen: v.etapa_origen,
      etapa_destino: v.etapa_destino,
      fecha_inicio: v.fecha_inicio,
      fecha_fin: v.fecha_fin
    });
  });
}
app.registerAsync(obtenerViaje);


/** Crea un viaje y genera automáticamente las jornadas de sus etapas. */
function crearViaje(idPeregrino, idRuta, etapaOrigen, etapaDestino, fechaInicio, callback) {
  var sql = `
    INSERT INTO viajes (peregrino_id, ruta_id, etapa_origen, etapa_destino, fecha_inicio)
    VALUES (?, ?, ?, ?, ?)
  `;
  conexion.query(sql, [
    parseInt(idPeregrino),
    parseInt(idRuta),
    parseInt(etapaOrigen),
    parseInt(etapaDestino),
    fechaInicio || null
  ], function (err, result) {
    if (err){
      console.log("Error en crear viaje", err);
      return callback(null);
    } 
    var nuevoId = result.insertId;

    // Crear jornadas
    var sqlEtapas = "SELECT orden FROM etapas WHERE ruta_id = ? AND orden BETWEEN ? AND ? ORDER BY orden";
    conexion.query(sqlEtapas, [idRuta, etapaOrigen, etapaDestino], function (err2, rowsE) {
      if (err2){
        console.log("Error en crear viaje", err)
        return callback(nuevoId);
      } 
      if (rowsE.length === 0){
        return callback(nuevoId);
      } 

      var insertJ = "INSERT INTO jornadas (viaje_id, etapa) VALUES ?";
      var values = rowsE.map(r => [nuevoId, r.orden]);
      conexion.query(insertJ, [values], function () {
        callback(nuevoId);
      });
    });
  });
}
app.registerAsync(crearViaje);


/** Elimina un viaje por su ID. */
function eliminarViaje(id, callback) {
  conexion.query("DELETE FROM viajes WHERE id = ?", [parseInt(id)], function (err, result) {
    if (err){
      console.log("Error en eliminar viaje", err);
      return callback(null);
    } 
    callback(result.affectedRows > 0);
  });
}
app.registerAsync(eliminarViaje);


/** Finaliza un viaje estableciendo la fecha de fin si aún no está finalizado. */
function finalizarViaje(id, callback) {
  conexion.query("UPDATE viajes SET fecha_fin = NOW() WHERE id = ? AND fecha_fin IS NULL", [parseInt(id)], function (err, result) {
    if (err){
      console.log("Error en finalizar viaje", err);
      return callback(null);
    } 
    callback(result.affectedRows > 0);
  });
}
app.registerAsync(finalizarViaje);


/** Obtiene las jornadas asociadas a un viaje, ordenadas por etapa. */
function obtenerJornadas(idViaje, callback) {
  conexion.query("SELECT * FROM jornadas WHERE viaje_id = ? ORDER BY etapa", [parseInt(idViaje)], function (err, rows) {
    if (err){
      console.log("Error en obtener jornadas", err);
      return callback(null);
    } 
    callback(rows.map(j => ({
      viaje: j.viaje_id,
      etapa: j.etapa,
      fecha_inicio: j.fecha_inicio,
      fecha_fin: j.fecha_fin
    })));
  });
}
app.registerAsync(obtenerJornadas);

/** Inicia una jornada (crea o actualiza fecha_inicio) para una etapa concreta. */
function iniciarJornada(idViaje, etapa, callback) {
  var sql = "UPDATE jornadas SET fecha_inicio = NOW() WHERE viaje_id = ? AND etapa = ? AND fecha_inicio IS NULL";
  conexion.query(sql, [idViaje, etapa], function (err, result) {
    if (err){
      console.log("Error en iniciar jornada", err)
      return callback(null);
    } 
    if (result.affectedRows > 0) return callback(true);

    conexion.query("INSERT INTO jornadas (viaje_id, etapa, fecha_inicio) VALUES (?, ?, NOW())", [idViaje, etapa], function (err2) {
      if (err2){
        console.log("Error en iniciar jornada", err2);
        return callback(null);
      } 
      callback(true);
    });
  });
}
app.registerAsync(iniciarJornada);

/** Finaliza una jornada y, si era la última pendiente, finaliza también el viaje. */
function finalizarJornada(idViaje, etapa, callback) {
  var sql = "UPDATE jornadas SET fecha_fin = NOW() WHERE viaje_id = ? AND etapa = ? AND fecha_fin IS NULL";
  conexion.query(sql, [idViaje, etapa], function (err, result) {
    if (err){
      console.log("Error en finalizar jornada", err)
      return callback(null);
    } 
    if (result.affectedRows === 0){
      return callback(false);
    } 

    conexion.query("SELECT COUNT(*) AS pendientes FROM jornadas WHERE viaje_id = ? AND fecha_fin IS NULL", [idViaje], function (err2, rows) {
      if (!err2 && rows[0].pendientes === 0) {
        conexion.query("UPDATE viajes SET fecha_fin = NOW() WHERE id = ? AND fecha_fin IS NULL", [idViaje]);
      }
      callback(true);
    });
  });
}
app.registerAsync(finalizarJornada);

/** Obtiene los mensajes de un viaje ordenados por fecha. */
function obtenerMensajes(idViaje, callback) {
  conexion.query("SELECT * FROM mensajes WHERE viaje_id = ? ORDER BY fecha", [idViaje], function (err, rows) {
    if (err){
      console.log("Error en obtener mensajes", err);
      return callback(null);
    } 
    callback(rows.map(m => ({
      id: m.id,
      sanitario: m.sanitario_id,
      peregrino: null,
      viaje: m.viaje_id,
      texto: m.texto,
      fecha: m.fecha,
      etapa: m.etapa
    })));
  });
}
app.registerAsync(obtenerMensajes);

/** Crea un mensaje asociado a un viaje (mensaje enviado por peregrino). */
function crearMensaje(idViaje, texto, etapa, callback) {
  var sql = "INSERT INTO mensajes (sanitario_id, viaje_id, texto, fecha, etapa) VALUES (NULL, ?, ?, NOW(), ?)";
  conexion.query(sql, [idViaje, texto, etapa || null], function (err, result) {
    if (err){
      console.log("Error en crear mensaje", err);
      return callback(null);
    } 
    callback(result.insertId);
  });
}
app.registerAsync(crearMensaje);

/** Elimina un mensaje por su ID. */
function eliminarMensaje(id, callback) {
  conexion.query("DELETE FROM mensajes WHERE id = ?", [parseInt(id)], function (err, result) {
    if (err){
      console.log("Error en eliminar mensaje", err);
      return callback(null);
    } 
    callback(result.affectedRows > 0); // devuelve true o false
  });
}
app.registerAsync(eliminarMensaje);

// --------------------------------------------------
console.log("[RPC] Servidor RPC operativo.");




//REST ES EL SANITARIO
var pantallaActual = "login-container";
var idSanitarioActual = 0;
var idPeregrino = 0;
var idViajeActual = 0;
var idRutaActual = 0; 


function cambiarPantalla(pantalla) {
  document.getElementById(pantallaActual).classList.remove("on");
  document.getElementById(pantalla).classList.add("on");
  pantallaActual = pantalla; 
}



// ===========================
// WEBSOCKET PARA SANITARIO
// ===========================
let socketSanitario = null;

function conectarWebSocketSanitario(idSanitario) {
    socketSanitario = new WebSocket("ws://localhost:4000");

    socketSanitario.onopen = function () { 
        console.log(" Sanitario conectado al WebSocket");
        socketSanitario.send(JSON.stringify({
            tipo: "login",
            rol: "sanitario",
            id: idSanitario 
        }));
    };

    socketSanitario.onmessage = function (event) {
        const data = JSON.parse(event.data);
        console.log(" Aviso recibido en sanitario:", data);

        if (data.tipo === "aviso") { 
            mostrarAvisoSanitario(data.aviso);
        }
    };

    socketSanitario.onclose = function () {
        console.log(" Desconectado del WebSocket");
    };
} 


function mostrarAvisoSanitario(aviso) {
  console.log("Intentando pintar aviso:", aviso);

  const tabla = document.getElementById("tabla_avisos_sanitario");

  if (!tabla) {
    console.warn(" No se encontró la tabla #tabla_avisos_sanitario");
    return;
  }


  const pantallaVisible = document.getElementById("home").classList.contains("on");
  if (!pantallaVisible) {
    console.warn(" Pantalla 'home' no visible. Retrasando inserción del aviso...");
    setTimeout(() => mostrarAvisoSanitario(aviso), 300); // Reintenta en 300ms
    return;
  }

  const row = document.createElement("tr");

  const celdaFecha = document.createElement("td");
  celdaFecha.innerText = new Date().toLocaleString();

  const celdaTexto = document.createElement("td");
  celdaTexto.innerText = aviso.texto;
  celdaTexto.className = "aviso-" + aviso.tipo;

  row.appendChild(celdaFecha);
  row.appendChild(celdaTexto);

  tabla.appendChild(row);
}


function loginSanitario() {
  var usuario = document.getElementById("username").value;
  var contrasena = document.getElementById("password").value;

  if (!usuario || !contrasena) {
    alert("Por favor, completa ambos campos.");
    return;
  }

  var datos = { login: usuario, password: contrasena };

  
  rest.post("/api/sanitarios/login", datos, function(estado, respuesta) {
  if (estado === 200) {
    alert("Inicio de sesión exitoso");
    idSanitarioActual = respuesta.id;
    sessionStorage.setItem("idSanitario", respuesta.id);
    sessionStorage.setItem("jwt", respuesta.token); 

    conectarWebSocketSanitario(idSanitarioActual);
    sanitarioSinContrasena();
    obtenerRutas();
    obtenerViajesActivos();
    cargarRankingMinisterio();
    } else {
      alert("Error en el login, verifique sus credenciales");
    }
});

} 


function registrar() {
    var usuario = { 
        nombre: document.getElementById("nombre").value.trim(), 
        apellidos: document.getElementById("apellidos").value.trim(),
        login: document.getElementById("usuario").value.trim(),
        password: document.getElementById("pass").value.trim()
    };

    rest.post("/api/sanitarios", usuario, function(status, res) {
        if (status === 201) {
            alert("Registro exitoso");
            cambiarPantalla("login-container");
        } else {
            alert("Error. No se ha podido registrar al usuario");
        }
    });
}



function actualizarSanitario() {
  var datos = {
    nombre: document.getElementById("editarNombre").value,
    apellidos: document.getElementById("editarApellidos").value,
    login: document.getElementById("editarUsuario").value,
    password: document.getElementById("editarContrasena").value
  };
  rest.put("/api/sanitarios/" + idSanitarioActual, datos, function(status, res) {
    if (status === 200) {
      alert("Datos actualizados");
      cambiarPantalla("home");
    } else {
      alert("Error al actualizar");
    }
  });
}


function sanitarioSinContrasena() { 
  rest.get("/api/sanitarios/" + idSanitarioActual, function(estado, res) {
    if (estado === 200) {
      document.getElementById("nombreIntroducido").innerHTML = res.nombre;
      document.getElementById("apellidoIntroducido").innerHTML = res.apellidos;
      cambiarPantalla("home");
      obtenerRutas();
      obtenerViajesActivos();
      cargarRankingMinisterio();
}});
}


function obtenerRutas() {  
  rest.get("/api/rutas", function(estado, arrayRutas) { 
    if (estado !== 200) {
      alert("Error al cargar la lista de rutas.");
      return;
    }

    var selectRutas = document.getElementById("filtroRuta"); 

    selectRutas.innerHTML = '<option value="">Todas las rutas</option>'; 
    for (var i = 0; i < arrayRutas.length; i++) {
      var option = document.createElement("option");
      option.value = arrayRutas[i].nombre; 
      option.innerText = arrayRutas[i].nombre; 
      selectRutas.appendChild(option); 
    }
  });
}


function obtenerEtapasRuta() {
  var etapaSelect = document.getElementById("etapa");
  if (!etapaSelect) {
      console.error("El elemento select de etapas no se encontró.");
      return;
  }

  etapaSelect.innerHTML = '<option value="">Seleccione etapa</option>'; 

  rest.get(`/api/rutas/${idRutaActual}/etapas`, function(estado, etapas) {
      if (estado !== 200) {
          console.error("Error al obtener etapas de la ruta seleccionada.");
          return;
      }

      if (etapas.length === 0) {
          console.warn("No hay etapas para esta ruta.");
          return;
      }

      etapas.forEach(etapa => {
          var option = document.createElement("option");
          option.value = etapa.orden; 
          option.innerText = etapa.origen; 
          etapaSelect.appendChild(option);
      });
  });
}


function obtenerViajesActivos() {
  rest.get("/api/viajes-activos", function(estado, viajes) {
    if (estado === 200) {
      var tablaPeregrinos = document.getElementById("peregrinos");
      tablaPeregrinos.innerHTML = `
        <tr>
          <th>Nombre</th>
          <th>Ruta</th>
          <th>Fecha Inicio</th>
          <th>Acción</th>
        </tr>
      `;
      
      viajes.forEach(viaje => {
        rest.get("/api/peregrinos/" + viaje.peregrino, function(estadoPeregrino, peregrino) {
          if (estadoPeregrino === 200) {
            rest.get("/api/rutas/" + viaje.ruta, function(estadoRuta, ruta) {
              if (estadoRuta === 200) {
                agregarFilaTabla(peregrino, ruta, viaje);
              }
            });
          }
        });
      });
    }
  });
}




function agregarFilaTabla(peregrino, ruta, viaje) {
  var tabla = document.getElementById("peregrinos");
  tabla.innerHTML += `
    <tr>
      <td>${peregrino.nombre} ${peregrino.apellidos}</td>
      <td>${ruta.nombre}</td>
      <td>${new Date(viaje.fecha_inicio).toLocaleDateString()}</td>
      <td><button type="button" onclick="datosViaje(${viaje.peregrino}, ${viaje.id})">Abrir</button></td>
    </tr>
  `;
}


function filtrarTablaPorRutaSeleccionada(rutaElegida) {
  var tabla = document.getElementById("peregrinos");
  var filas = tabla.getElementsByTagName("tr"); 

  for (var i = 1; i < filas.length; i++) {
      var celdaRuta = filas[i].cells[1].innerText.trim();
      if (rutaElegida === "" || celdaRuta === rutaElegida) {
          filas[i].style.display = ""; 
      } else {
          filas[i].style.display = "none"; 
      }
  }
}

function obtenerTablaRutas() {
    rest.get("/api/rutas", function(status, rutas) {
      if (status === 200) {
        var tabla = document.getElementById("tablaRutas");
        tabla.innerHTML = `
          <tr>
            <th>ID</th>
            <th>Nombre</th>
            <th>Distancia</th>
          </tr>
        `;
        rutas.forEach(ruta => {
          var fila = document.createElement("tr");
          fila.innerHTML = `
            <td>${ruta.id}</td>
            <td>${ruta.nombre}</td>
            <td>${ruta.distancia} km</td>
          `;
          tabla.appendChild(fila);
        });
      } else {
        alert("Error al cargar las rutas.");
      }
    });
  }
  

function datosViaje(idPeregrino, idViaje) { 
  idViajeActual = idViaje;
  idPeregrinoActual= idPeregrino;
  cambiarPantalla("viaje");
  
  rest.get("/api/peregrinos/" + idPeregrino, function(statusPeregrino, peregrino) {
    if (statusPeregrino === 200) {
      document.getElementById("datosPeregrino").innerHTML = ` 
        <li>ID: ${peregrino.id}</li>
        <li>Nombre: ${peregrino.nombre}</li>
        <li>Apellidos: ${peregrino.apellidos}</li>
        <li>Fecha de Nacimiento: ${new Date(peregrino.fecha_nacimiento).toLocaleDateString()}</li> 
        <li>Género: ${peregrino.genero}</li>
        <li>Altura: ${peregrino.altura} cm</li>
        <li>Peso: ${peregrino.peso} kg</li>
      `;
    }
  });

  rest.get("/api/viajes/" + idViaje, function(statusViaje, viaje) {
    if (statusViaje === 200) {
      rest.get("/api/rutas", function(statusRutas, rutas) { 
        if (statusRutas === 200) {
          var rutaEncontrada = rutas.find(r => r.id === viaje.ruta); 
          if (rutaEncontrada) {
            idRutaActual = rutaEncontrada.id;
            document.getElementById("datosViaje").innerHTML = ` 
              <li>Ruta: ${rutaEncontrada.nombre}</li>
              <li>Fecha Inicio: ${new Date(viaje.fecha_inicio).toLocaleDateString()}</li>
              <li>Fecha fin: ${viaje.fecha_fin ? new Date(viaje.fecha_fin).toLocaleDateString() : "Pendiente"}</li>
            `;
            //Tabla etapas
            rest.get(`/api/rutas/${rutaEncontrada.id}/etapas`, function(statusEtapas, etapas) {
              if (statusEtapas === 200) {
                rest.get(`/api/viajes/${idViaje}/jornadas`, function(statusJornadas, jornadas) {
                  if (statusJornadas === 200) {
                    let tabla = document.getElementById("tablaEtapas").getElementsByTagName('tbody')[0]; 
                    tabla.innerHTML = ""; 
                    etapas.sort((a, b) => a.orden - b.orden); 
                    for (var j = 0; j < etapas.length; j++) { 
                      var etapa = etapas[j];
                      var jornada = jornadas.find(j => j.etapa === etapa.orden); 
                      let inicio = jornada ? new Date(jornada.fecha_inicio).toLocaleTimeString() : "-";
                      let fin = jornada ? new Date(jornada.fecha_fin).toLocaleTimeString() : "-";
                      let duracion = jornada ? (((new Date(jornada.fecha_fin) - new Date(jornada.fecha_inicio)) / 60000) + " min") : "-";
                      let fila = tabla.insertRow();
                      fila.innerHTML = `
                        <td>${j + 1}</td>
                        <td>${etapa.origen}</td>
                        <td>${etapa.destino}</td>
                        <td>${etapa.distancia} km</td>
                        <td>${etapa.dificultad}</td>
                        <td>${etapa.desnivel}</td>
                        <td>${inicio}</td>
                        <td>${fin}</td>
                        <td>${duracion}</td>
                      `;
                    }
                  }
                });
              }
            });
          }
        }
      });
    }
  });

  cargarMensajes();
}


function crearMensaje() {
  var etapaSelect = document.getElementById("etapa"); 
  if (!etapaSelect) {
    console.error("El elemento select de etapas no se encontró.");
    return;
  }
  var etapaSeleccionada = etapaSelect.value;  
  var textoMensaje = document.getElementById("texto").value;
  if (!etapaSeleccionada) {
    alert("Por favor, selecciona una etapa antes de enviar el mensaje.");
    return;
  }
  var mensaje = {
    sanitario: idSanitarioActual || null, 
    texto: textoMensaje,
    etapa: etapaSeleccionada
  };
  rest.post("/api/viajes/" + idViajeActual + "/mensaje", mensaje, function(estado, res) { 
    if (estado === 201) {
      alert("Mensaje enviado.");
            const nombreSanitario = document.getElementById("nombreIntroducido").innerText;
            const apellidoSanitario = document.getElementById("apellidoIntroducido").innerText;

            const textoAviso = `${nombreSanitario} ${apellidoSanitario} ha escrito un mensaje`;
            const aviso = {
              tipo: "individual",
              texto: textoAviso,
              destinatario: idPeregrinoActual  // el id del peregrino de este viaje
            };

            socketSanitario.send(JSON.stringify({ tipo: "aviso", aviso }));

      cargarMensajes();  
      cambiarPantalla("viaje"); 
    } else {
      alert("Error. No se ha podido enviar el mensaje");
    }
  });
}

function quitarMensaje(idMensaje) { 
  rest.delete(`/api/mensajes/${idMensaje}`, function(estado, res) {
    if (estado === 200) {
      console.log("Mensaje eliminado con éxito");
      var fila = document.querySelector(`tr[data-id="${idMensaje}"]`);
      if (fila) { fila.remove(); } 
    } else {
      console.error("Error al eliminar el mensaje: ", res.error);
    }
  });
}

//Crea la tabla de mensaje en la pantalla viaje
function cargarMensajes() {
  rest.get(`/api/viajes/${idViajeActual}/mensajes`, function(codigoEstado, mensajes) {
    if (codigoEstado !== 200) {
      console.error("Error al obtener mensajes para este viaje");
      return;
    }

    let tabla = document.getElementById("tablaMensajes").querySelector("tbody");
    tabla.innerHTML = "";

    mensajes.forEach(mensaje => {
      const fila = document.createElement("tr");
      fila.dataset.id = mensaje.id;

      // Aplicar clases CSS según el remitente. 
      if (mensaje.sanitario) {
        fila.className = (mensaje.sanitario === idSanitarioActual) ? "mensaje propio" : "mensaje sanitario";
      } else if (mensaje.peregrino) {
        fila.className = "mensaje peregrino";
      } else {
        fila.className = "mensaje desconocido";
      }

      // Fecha
      const celdaFecha = document.createElement("td");
      celdaFecha.innerText = new Date(mensaje.fecha).toLocaleString();
      fila.appendChild(celdaFecha);

      // Etapa
      const celdaEtapa = document.createElement("td");
      celdaEtapa.innerText = mensaje.etapa || "No especificada";
      fila.appendChild(celdaEtapa);

      // Remitente
      const celdaRemitente = document.createElement("td"); 
      if (mensaje.peregrino) {
        celdaRemitente.innerText = "Peregrino";
      } else if (mensaje.sanitario) {
        if (mensaje.sanitario === idSanitarioActual) {
          const nombreActual = document.getElementById("nombreIntroducido").innerText;
          const apellidoActual = document.getElementById("apellidoIntroducido").innerText;
          celdaRemitente.innerText = nombreActual + " " + apellidoActual;
        } else {
          rest.get("/api/sanitarios/" + mensaje.sanitario, function(status, res) {
            if (status === 200) {
              celdaRemitente.innerText = res.nombre + " " + res.apellidos;
            } else {
              celdaRemitente.innerText = "Sanitario";
            }
          });
        }
      } else {
        celdaRemitente.innerText = "Desconocido";
      }
      fila.appendChild(celdaRemitente);

      // Texto del mensaje
      const celdaTexto = document.createElement("td");
      celdaTexto.innerText = mensaje.texto || "Mensaje vacío";
      fila.appendChild(celdaTexto);

      // Acción 
      const celdaAccion = document.createElement("td");
      if (mensaje.sanitario === idSanitarioActual) {
        const botonEliminar = document.createElement("button");
        botonEliminar.innerText = "Eliminar";
        botonEliminar.onclick = function () {
          quitarMensaje(mensaje.id); 
        };
        celdaAccion.appendChild(botonEliminar);
      }
      fila.appendChild(celdaAccion);

      tabla.appendChild(fila);
    });
  });
}



// ===============================
// RANKING MINISTERIO (GET)
// ===============================
const API_MINISTERIO_GET = "https://undefined.ua.es/telemedicina/api/datos";

// id_area 
const NOMBRE_CA = {
  1: "Andalucía",
  2: "Aragón",
  3: "Asturias",
  4: "Islas Baleares",
  5: "Canarias",
  6: "Cantabria",
  7: "Castilla-La Mancha",
  8: "Castilla y León",
  9: "Cataluña",
  10: "Comunidad de Madrid",
  11: "Comunidad Foral de Navarra",
  12: "Comunidad Valenciana",
  13: "Extremadura",
  14: "Galicia",
  15: "País Vasco",
  16: "Principado de Asturias",
  17: "Región de Murcia",
  18: "La Rioja",
};


function formateaKm(n) {
  if (n && typeof n === "object" && "km" in n) {
    const num = Number(n.km);
    if (!isFinite(num) || num < 0 || num >= 100) return 0;
    return num.toFixed(1);
  }

  const num = Number(n);
  return isFinite(num) ? num.toFixed(1) : 0;
}





/**
 * Llama al GET del Ministerio y construye el ranking
 * sumando todos los km de cada id_area.
 */
function cargarRankingMinisterio() {
   rest.get(API_MINISTERIO_GET, function (estado, envios) {
    if (estado !== 200 || !Array.isArray(envios)) {
      console.error("Error obteniendo ranking del Ministerio:", envios);
      const tbody = document.querySelector("#tablaRanking tbody");
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="3">No se pudo cargar el ranking.</td></tr>`;
      }
      return;
    }
      // envios: [{ id_area, fecha, datos:[{km,...}, ...] }, ...]
      const acumulado = {}; 

      envios.forEach(envio => { 
          const id = Number(envio.id_area); 
          if (!id || !Array.isArray(envio.datos)) return; 
           
          let sumaEnvio = 0; 

          for (let i = 0; i < envio.datos.length; i++) {
            const reg = envio.datos[i];   
            const v = Number(reg.km);     

            if (isFinite(v)) {
              sumaEnvio = sumaEnvio + v;
            }
          }

          acumulado[id] = (acumulado[id] || 0) + sumaEnvio;

      });

      const ranking = Object.entries(acumulado) 
        .map(([id, km]) => ({ 
          id_area: Number(id),
          nombre: NOMBRE_CA[id],
          km
        }))
        .sort((a, b) => b.km - a.km); 

      const tbody = document.querySelector("#tablaRanking tbody"); 
      if (!tbody) return;
      tbody.innerHTML = ""; 
      ranking.forEach((item, idx) => { 
        const tr = document.createElement("tr"); 
        tr.innerHTML = ` 
          <td>${idx + 1}</td> 
          <td>${item.nombre}</td>
          <td>${formateaKm(item.km)}</td>
        `;
        tbody.appendChild(tr); 
      });
    })
    
}



function yyyymmdd(dateObj) {
  const d = new Date(dateObj);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0"); 
  return `${d.getFullYear()}-${m}-${day}`;
} 


function salir() {
  sessionStorage.removeItem("jwt");
  sessionStorage.removeItem("idSanitario");
  cambiarPantalla("login-container");
}

// main.js
//RPC ES EL PEREGRINO
const app = rpc("localhost", "gestion_peregrinos");

// Procedimientos RPC
var obtenerRutas         = app.procedure("obtenerRutas");
var obtenerEtapas        = app.procedure("obtenerEtapas");
var loginPeregrino       = app.procedure("loginPeregrino");
var crearPeregrino       = app.procedure("crearPeregrino");
var actualizarPeregrino  = app.procedure("actualizarPeregrino");
var obtenerPeregrino     = app.procedure("obtenerPeregrino");
var obtenerSanitario     = app.procedure("obtenerSanitario");
var obtenerViajes        = app.procedure("obtenerViajes");
var obtenerViaje         = app.procedure("obtenerViaje");
var crearViajeRPC        = app.procedure("crearViaje");     
var eliminarViaje        = app.procedure("eliminarViaje");
var finalizarViaje       = app.procedure("finalizarViaje");
var obtenerJornadas      = app.procedure("obtenerJornadas");
var iniciarJornadaRPC    = app.procedure("iniciarJornada");   
var finalizarJornadaRPC  = app.procedure("finalizarJornada");
var obtenerMensajes      = app.procedure("obtenerMensajes");
var crearMensaje         = app.procedure("crearMensaje");
var eliminarMensaje      = app.procedure("eliminarMensaje");

// Variables globales
let cachedRutas = [];       
let currentViajeId = null;  
// WebSocket
let socket = null;
let avisos = []; 

function conectarWebSocket(idPeregrino) { 
    socket = new WebSocket("ws://localhost:4000"); 

    socket.onopen = function () { 
        console.log("Conectado al WebSocket");

        socket.send(JSON.stringify({
            tipo: "login",
            rol: "peregrino",
            id: idPeregrino
        })); 
    };

    socket.onmessage = function (event) { 
        const data = JSON.parse(event.data); 
        console.log(" Mensaje recibido del servidor:", data);
    
        if (data.tipo === "aviso") {
            console.log("Tipo de aviso:", data.aviso.tipo); 
            mostrarAviso(data.aviso); 
        }
       
    }
    

    socket.onclose = function () {
        console.log(" WebSocket cerrado");
    };
}

function desconectarWebSocket() {
    if (socket) {
        socket.close();
        socket = null;
    }
}


function mostrarAviso(aviso) {
    avisos.push(aviso);
    let row = document.createElement("tr");
    row.innerHTML = `
        <td>${formatearFechaISO(new Date())} ${formatearHoraISO(new Date())}</td>
        <td style="color: ${colorAviso(aviso.tipo)}">${aviso.texto}</td>
    `;
    document.getElementById("tabla_avisos").appendChild(row);
}

function colorAviso(tipo) {
    if (tipo === "publico") return "red";
    if (tipo === "grupal") return "blue";
    if (tipo === "individual") return "green";
    return "black";
}


function enviarAvisoWS(tipo, texto, destinatario = null) {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;

    const aviso = {
        tipo, 
        texto,
        destinatario  
    };

    socket.send(JSON.stringify({
        tipo: "aviso",
        aviso
    }));
}


function iniciarSesion() {
    let codigoAcceso = document.getElementById("codigo_acceso").value;
    loginPeregrino(codigoAcceso, function(id) {
        if (id) {
            sessionStorage.setItem("idPeregrino", id);
            obtenerRutas(function(rutas) {
                cachedRutas = rutas;
                cargarInicio(id);
                conectarWebSocket(id); 

            });
        } else {
            alert("Código de acceso incorrecto");
        }
    });
}

function registrarPeregrino() {
    let altura = parseInt(document.getElementById("altura").value);
    let peso = parseInt(document.getElementById("peso").value);
    if (isNaN(altura) || isNaN(peso)) {
        alert("Altura y peso deben ser números.");
        return;
    }

    let peregrino = {
        nombre:            document.getElementById("nombre").value,
        apellidos:         document.getElementById("apellidos").value,
        fecha_nacimiento:  document.getElementById("fecha_nacimiento").value,
        genero:            document.getElementById("genero").value,
        altura:            altura,
        peso:              peso,
        codigo_acceso:     document.getElementById("codigo_registro").value
    };

    let esEdicion = document.getElementById("registro").dataset.edicion === "true";
    let idPeregrino = sessionStorage.getItem("idPeregrino");

    if (esEdicion) { 
        actualizarPeregrino(idPeregrino, peregrino, function(exito) {
            if (exito) {
                alert("Datos actualizados correctamente");
                document.getElementById("registro").dataset.edicion = "false";
                cargarInicio(idPeregrino);
                volverLogin(); 
            } else {
                alert("No se pudieron actualizar los datos");
            }
        });
    } else { 
        crearPeregrino(peregrino, function(id) {
            if (id) {
                alert("Registro exitoso, inicie sesión");
                volverLogin();
            } else {
                alert("Código de acceso ya en uso");
            }
        });
    }
}



function cargarInicio(idPeregrino) {
    obtenerPeregrino(idPeregrino, function(peregrino) {
        if (peregrino) {
            document.getElementById("bienvenida").innerText =
                `Bienvenido, ${peregrino.nombre} ${peregrino.apellidos};`; 
            listarViajes(idPeregrino);
            //cargarDatosMinisterio();
            document.getElementById("login").style.display = "none";
            document.getElementById("inicio").style.display = "block";
        }
    });
}


function mostrarPantallaNuevoViaje() {
    let selectRuta = document.getElementById("select_ruta");
    selectRuta.innerHTML = "";

    cachedRutas.forEach(r => {
        let opt = document.createElement("option");
        opt.value = r.id;
        opt.text  = r.nombre;
        selectRuta.appendChild(opt);
    });

    cargarEtapas();

    document.getElementById("fecha_nuevo_viaje").value = "";
    document.getElementById("inicio").style.display = "none";
    document.getElementById("nuevo_viaje").style.display = "block";
}


function cancelarNuevoViaje() {
    document.getElementById("nuevo_viaje").style.display = "none";
    document.getElementById("inicio").style.display = "block";
}


function cargarEtapas() {
    let idRuta = parseInt(document.getElementById("select_ruta").value);
    if (!idRuta) return;
    obtenerEtapas(idRuta, function(etapas) {
        etapas.sort((a, b) => a.orden - b.orden); 
        let selectOrigen  = document.getElementById("select_etapa_origen");
        let selectDestino = document.getElementById("select_etapa_destino");
        selectOrigen.innerHTML  = "";
        selectDestino.innerHTML = "";
        etapas.forEach(e => {
            let label = e.orden + ": " + e.origen + " - " + e.destino;
            let optO = document.createElement("option");
            optO.value = e.orden;
            optO.text  = label;
            selectOrigen.appendChild(optO);
            let optD = document.createElement("option");
            optD.value = e.orden;
            optD.text  = label;
            selectDestino.appendChild(optD);
        });
    });
}



function guardarNuevoViaje() {
    let idPeregrino = sessionStorage.getItem("idPeregrino");
    if (!idPeregrino) {
        alert("No hay peregrino activo");
        return;
    }
    let idRuta       = parseInt(document.getElementById("select_ruta").value);
    let etapaOrigen  = parseInt(document.getElementById("select_etapa_origen").value);
    let etapaDestino = parseInt(document.getElementById("select_etapa_destino").value);
    let fechaInicioStr = document.getElementById("fecha_nuevo_viaje").value;
    if (!idRuta || !etapaOrigen || !etapaDestino || !fechaInicioStr) {
        alert("Todos los campos son obligatorios");
        return;
    }
    if (etapaOrigen > etapaDestino) {
        alert("La etapa origen no puede ser mayor que la etapa destino");
        return;
    }
    let fechaInicio = new Date(fechaInicioStr);
+
    crearViajeRPC(idPeregrino, idRuta, etapaOrigen, etapaDestino, fechaInicio, function(idNuevoViaje) {
        if (idNuevoViaje) {
            alert("Viaje creado con éxito (ID=" + idNuevoViaje + ")");
            listarViajes(idPeregrino);
            cancelarNuevoViaje();
        } else {
            alert("Error al crear el viaje");
        }
    });
}


function listarViajes(idPeregrino) {
    obtenerViajes(idPeregrino, function(viajes) {
        let tbody = document.getElementById("lista_viajes");
        tbody.innerHTML = "";
        viajes.forEach(function(viaje) {
            let rutaObj    = cachedRutas.find(r => r.id == viaje.ruta);
            let nombreRuta = rutaObj ? rutaObj.nombre : "Ruta " + viaje.ruta;
            let row = tbody.insertRow();
            row.innerHTML = `
                <td>${nombreRuta}</td>
                <td>${formatearFechaISO(viaje.fecha_inicio)}</td>
                <td>${viaje.fecha_fin ? formatearFechaISO(viaje.fecha_fin) : "En curso"}</td>

                <td><button onclick="abrirViaje(${viaje.id})">Abrir</button></td>
                <td><button onclick="eliminarViajeRPC(${viaje.id})">Eliminar</button></td>
            `;
        });
    });
}

function eliminarViajeRPC(idViaje) {
    eliminarViaje(idViaje, function(exito) {
        if (exito) {
            alert("Viaje eliminado con éxito");
            listarViajes(sessionStorage.getItem("idPeregrino"));
        } else {
            alert("No se pudo eliminar el viaje");
        }
    });
}


function abrirViaje(idViaje) { 
    currentViajeId = idViaje; 
    obtenerViaje(idViaje, function(viaje) {
        document.getElementById("nombre_ruta").innerText   = viaje.ruta;
        document.getElementById("fecha_inicio").innerText  = formatearFechaISO(viaje.fecha_inicio);
        document.getElementById("fecha_fin").innerText     = viaje.fecha_fin ? formatearFechaISO(viaje.fecha_fin) : "En curso";

        document.getElementById("inicio").style.display = "none";
        document.getElementById("viaje").style.display  = "block";
        listarJornadas(idViaje);
        listarMensajes(idViaje);
    });
}


function listarJornadas(idViaje) {
    obtenerViaje(idViaje, function(viaje) {
        if (!viaje) {
            console.error("No se encontró el viaje con ID:", idViaje);
            return;
        }
        obtenerEtapas(viaje.ruta, function(etapas) { 
            if (!etapas || etapas.length === 0) {
                console.error("No se encontraron etapas para la ruta:", viaje.ruta);
                return;
            }
            obtenerJornadas(idViaje, function(jornadas) {  
                let tbody = document.getElementById("lista_jornadas");
                tbody.innerHTML = "";
                etapas.forEach(function(etapa) {
                    let jornada = jornadas.find(j => j.etapa == etapa.orden);
                    let inicio = jornada?.fecha_inicio ? `${formatearFechaISO(jornada.fecha_inicio)} ${formatearHoraISO(jornada.fecha_inicio)}` : "";
                    let fin    = jornada?.fecha_fin    ? `${formatearFechaISO(jornada.fecha_fin)} ${formatearHoraISO(jornada.fecha_fin)}` : "";

                    let accion  = "";

                    if (!jornada || !jornada.fecha_inicio) { 
                        accion = `<button onclick="iniciarJornadaFin(${idViaje}, ${etapa.orden}, true)">Iniciar</button>`;
                    } else if (!jornada.fecha_fin) { 
                        accion = `<button onclick="iniciarJornadaFin(${idViaje}, ${etapa.orden}, false)">Finalizar</button>`;
                    }
                    let row = tbody.insertRow();
                    row.innerHTML = `
                        <td>${etapa.origen}</td>
                        <td>${etapa.destino}</td>
                        <td>${etapa.distancia}</td>
                        <td>${etapa.dificultad}</td>
                        <td>${etapa.desnivel}</td>
                        <td>${inicio}</td>
                        <td>${fin}</td>
                        <td>${accion}</td>
                    `;
                });
            });
        });
    });
}


function iniciarJornadaFin(idViaje, numEtapa, esIniciar) {
    if (esIniciar) {
        iniciarJornadaRPC(idViaje, numEtapa, function(exito) {
            if (exito) {
                alert("Jornada iniciada");
                listarJornadas(idViaje);
                    obtenerPeregrino(sessionStorage.getItem("idPeregrino"), function(p) {
                        obtenerViaje(idViaje, function(viaje) {
                            obtenerEtapas(viaje.ruta, function(etapas) {
                                let etapa = etapas.find(e => e.orden === numEtapa);
                                if (!etapa) return;
                                let texto = `${p.nombre} ${p.apellidos} ha ${esIniciar ? "iniciado" : "finalizado"} la etapa ${numEtapa} ${etapa.origen}-${etapa.destino} (${viaje.fecha_inicio})`;
                                enviarAvisoWS("publico", texto); 
                            });
                        });
});

            } else {
                alert("Error al iniciar la jornada");
            }
        });
    } else {
        finalizarJornadaRPC(idViaje, numEtapa, function(exito) {
            if (exito) {
                alert("Jornada finalizada");
                listarJornadas(idViaje);
                obtenerPeregrino(sessionStorage.getItem("idPeregrino"), function(p) {
                    obtenerViaje(idViaje, function(viaje) {
                        obtenerEtapas(viaje.ruta, function(etapas) {
                        let etapa = etapas.find(e => e.orden === numEtapa);
                        if (!etapa) return;

                        let texto = `${p.nombre} ${p.apelidos} ha finalizado la etapa ${numEtapa} ${etapa.origen}-${etapa.destino} (${viaje.fecha_inicio})`;
                        enviarAvisoWS("publico", texto);
                        });
                    });
                    });

            } else {
                alert("Error al finalizar la jornada");
            }
        });
    }
}



function listarMensajes(idViaje) {
    obtenerMensajes(idViaje, function(mensajes) {
        let tbody = document.getElementById("lista_mensajes");
        tbody.innerHTML = "";
        mensajes.forEach(function(mensaje) {
            let row = tbody.insertRow();
            if (mensaje.sanitario) {
                obtenerSanitario(mensaje.sanitario, function(datosSanitario) {
                    let nombreSanitario = datosSanitario ? datosSanitario.nombre : "";
                    row.innerHTML = `
                        <td>${mensaje.fecha}</td>
                        <td>${mensaje.etapa}</td>
                        <td>${nombreSanitario}</td>
                        <td class="mensaje-sanitario">${mensaje.texto}</td>
                        <td><button onclick="eliminarMensajeRPC(${mensaje.id})">Eliminar</button></td>
                    `;
                });
            } else {
                row.innerHTML = `
                    <td>${mensaje.fecha}</td>
                    <td>${mensaje.etapa}</td>
                    <td></td>
                    <td class="mensaje-peregrino">${mensaje.texto}</td>
                    <td><button onclick="eliminarMensajeRPC(${mensaje.id})">Eliminar</button></td>
                `;
            }
        });
    });
}


function eliminarMensajeRPC(idMensaje) {
    eliminarMensaje(idMensaje, function(exito) {
        if (exito) {
            alert("Mensaje eliminado con éxito");
            listarMensajes(currentViajeId);
        } else {
            alert("No se pudo eliminar el mensaje");
        }
    });
}



function mostrarPantallaNuevoMensaje() {
    if (!currentViajeId) {
        alert("No se ha seleccionado ningún viaje.");
        return;
    }
    obtenerViaje(currentViajeId, function(viaje) {
        if (!viaje) {
            alert("No se encontró el viaje.");
            return;
        }
        obtenerEtapas(viaje.ruta, function(etapas) {
            let selectEtapa = document.getElementById("select_mensaje_etapa");
            selectEtapa.innerHTML = "";
            etapas.sort((a, b) => a.orden - b.orden);
            etapas.forEach(e => {
                let opt = document.createElement("option");
                opt.value = e.orden;
                opt.text  = e.orden + ": " + e.origen + " - " + e.destino;
                selectEtapa.appendChild(opt);
            });
        });
    });
    document.getElementById("mensaje_texto").value = "";
    document.getElementById("viaje").style.display = "none";
    document.getElementById("nuevo_mensaje").style.display = "block";
}

function cancelarNuevoMensaje() {
    document.getElementById("nuevo_mensaje").style.display = "none";
    document.getElementById("viaje").style.display = "block";
}

function guardarNuevoMensaje() {
    if (!currentViajeId) {
        alert("No se ha seleccionado ningún viaje.");
        return;
    }
    let etapa = parseInt(document.getElementById("select_mensaje_etapa").value);
    let texto = document.getElementById("mensaje_texto").value.trim();
    if (!texto) {
        alert("El mensaje no puede estar vacío.");
        return;
    }
    crearMensaje(currentViajeId, texto, etapa, function(idMensaje) {
        if (idMensaje) {
            alert("Mensaje añadido con éxito (ID=" + idMensaje + ")");
            listarMensajes(currentViajeId);
            cancelarNuevoMensaje();
            //LO AÑADIMOS POR WEBSOCKET
            obtenerPeregrino(sessionStorage.getItem("idPeregrino"), function(p) {
                let texto = `${p.nombre} ${p.apellidos} ha escrito un mensaje`;
                enviarAvisoWS("grupal", texto);
            });
            
        } else {
            alert("Error al añadir el mensaje");
        }
    });
}



// ENVÍO DE DATOS AL MINISTERIO (POST) + VALIDACIONES

const ID_AREA = 8; // Castilla y León
const API_MINISTERIO = "https://undefined.ua.es/telemedicina/api/datos"; 

function yyyymmdd(dateObj) {
  const d = new Date(dateObj);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0"); 
  return `${d.getFullYear()}-${m}-${day}`;
} 


function validaKmEtapa(distancia, numEtapa, origen, destino, errores) {
  const km = Number(distancia);
  if (isNaN(km)) {//isNaN=> not a number
    errores.push(`Etapa ${numEtapa} ${origen}-${destino}: distancia no válida.`);
  } else if (km < 0) {
    errores.push(`Etapa ${numEtapa} ${origen}-${destino}: kms no pueden ser negativos.`);
  } else if (km > 100) {
    errores.push(`Etapa ${numEtapa} ${origen}-${destino}: no puede tener más de 100 kms (tiene ${km}).`);
  }
  return km;
}


function enviarDatosMinisterio() {
  var idPeregrino = sessionStorage.getItem("idPeregrino"); 
  if (!idPeregrino) {
    alert("Inicia sesión para poder enviar los datos.");
    return;
  }

  obtenerPeregrino(idPeregrino, function (p) {
    if (!p) {
      alert("No se han podido cargar los datos del peregrino.");
      return;
    }

    obtenerViajes(idPeregrino, function (viajes) {
      if (!viajes || viajes.length === 0) {
        postMinisterio(p, []);
        return;
      }

      let pendientes = viajes.length; 
      var datosAEnviar = [];
      var errores = [];

      viajes.forEach(v => { 
        obtenerEtapas(v.ruta, function (etapas) {
          obtenerJornadas(v.id, function (jornadas) {
            if (Array.isArray(jornadas)) { 
              jornadas.forEach(j => { 
                var e = etapas.find(x => x.orden === j.etapa); 
                if (!e) return;


                var km = validaKmEtapa(e.distancia, e.orden, e.origen, e.destino, errores);


                datosAEnviar.push({
                  nombre: p.nombre,
                  apellidos: p.apellidos,
                  origen: e.origen,
                  destino: e.destino,
                  km: km,          
                  fecha_inicio: j.fecha_inicio ? yyyymmdd(j.fecha_inicio) : null,
                  fecha_fin: j.fecha_fin ? yyyymmdd(j.fecha_fin) : null
                });
              });
            }

            if (--pendientes === 0) { 
              if (errores.length > 0) {
                alert(
                  "No se han enviado los datos por incumplir las restricciones:\n\n" +
                  errores.join("\n")
                );
                console.warn("Errores de validación:", errores);
                return;
              }

              postMinisterio(p, datosAEnviar);
            }
          });
        });
      });
    });
  });
}


function postMinisterio(peregrino, datosEtapas) {
  const payload = {
    id_area: ID_AREA,
    fecha: yyyymmdd(new Date()),
    datos: datosEtapas 
  };
    console.log("Enviando datos:", payload);

    rest.post(API_MINISTERIO, payload, function (resultado) {
    console.log("Datos enviados correctamente:", resultado);
    alert("Datos enviados al Ministerio.");
    });

}



const API_MINISTERIO_GET = "https://undefined.ua.es/telemedicina/api/datos";

function examen() {
    rest.get(API_MINISTERIO_GET, function(status, envios) {
        var filtrados = envios.filter( e => Number(e.id_area) == 1);

        var numJornadasCorrectas = 0;

        filtrados.forEach( envio => {
            var datos = envio.datos;

            datos.forEach(dato => {
                if (!dato.nombre || !dato.apellidos || !dato.origen || !dato.destino || !dato.km || !dato.fecha_inicio || !dato.fecha_fin) {

                }
                else {
                    numJornadasCorrectas++;
                }
            });
        });
        console.log("El num de etapas de Andalucia introducidas correctamente es: " + numJornadasCorrectas);

        var numCoinciden = 0;
        envios.forEach(envio => {
            var datos = envio.datos;
            datos.forEach(dato => {
                if (dato.origen == dato.destino) {
                    numCoinciden++;
                }
            });
        });
        console.log("El num de etapas en las que el origen y el destino coinciden es: " + numCoinciden);
    });
}







//Otros botones
function cerrarSesion() {
    sessionStorage.removeItem("idPeregrino");
    document.getElementById("inicio").style.display = "none";
    document.getElementById("login").style.display  = "block";
    desconectarWebSocket();

}

function volverInicio() {
    document.getElementById("viaje").style.display  = "none";
    document.getElementById("inicio").style.display = "block";
}

function mostrarRegistro() {
    document.getElementById("login").style.display    = "none";
    document.getElementById("registro").style.display = "block";
}

function volverLogin() {
    document.getElementById("registro").dataset.edicion = "false";
    document.getElementById("registro").style.display = "none";
    document.getElementById("login").style.display = "block";
}


function mostrarEditarPeregrino() {
    let idPeregrino = sessionStorage.getItem("idPeregrino");
    if (!idPeregrino) return;

    obtenerPeregrino(idPeregrino, function(p) {
        if (!p) return;

        document.getElementById("nombre").value = p.nombre;
        document.getElementById("apellidos").value = p.apellidos;
        document.getElementById("fecha_nacimiento").value = p.fecha_nacimiento;
        document.getElementById("genero").value = p.genero;
        document.getElementById("altura").value = p.altura;
        document.getElementById("peso").value = p.peso;

        document.getElementById("inicio").style.display = "none";
        document.getElementById("registro").style.display = "block";

        document.getElementById("registro").dataset.edicion = "true";
    });
}



// Al cargar la página
window.onload = function () {
    let idPeregrino = sessionStorage.getItem("idPeregrino");
    if (idPeregrino) {
        obtenerRutas(function(rutas) {
            cachedRutas = rutas;
            cargarInicio(idPeregrino);
        });
    }
};


function formatearFechaISO(fechaISO) {
    if (!fechaISO) return "";
    const fecha = new Date(fechaISO);
    return fecha.toLocaleDateString("es-ES"); // formato dd/mm/yyyy
}

function formatearHoraISO(fechaISO) {
    if (!fechaISO) return "";
    const fecha = new Date(fechaISO);
    return fecha.toLocaleTimeString("es-ES", { hour: '2-digit', minute: '2-digit' }); // HH:MM
}


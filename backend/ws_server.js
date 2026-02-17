// ws_server.js
var WebSocket = require("ws"); 

var wss = new WebSocket.Server({ port: 4000 }); 

console.log("Servidor WebSocket escuchando en puerto 4000");

var clientes = []; 


//  Estructura: { socket, tipo: 'peregrino' | 'sanitario', id }

wss.on("connection", function (socket) { 
    console.log("Nuevo cliente conectado");

    socket.on("message", function (msg) { 
        try {
            var data = JSON.parse(msg); 

            // LOGIN DEL CLIENTE
            if (data.tipo === "login") {
                console.log(` Cliente identificado: ${data.rol} ${data.id}`);
                clientes.push({ socket, tipo: data.rol, id: data.id });
                return; 
            }

            // AVISO RECIBIDO
            if (data.tipo === "aviso") { 
                const aviso = data.aviso;  
                console.log(` Aviso recibido tipo: ${aviso.tipo} -> ${aviso.texto}`);

                if (aviso.tipo === "publico") {
                    enviarATodos(aviso);
                } else if (aviso.tipo === "grupal") {  
                    enviarASanitarios(aviso);
                } else if (aviso.tipo === "individual") { 
                    enviarAPeregrino(aviso.destinatario, aviso);
                } else {
                    console.error("Tipo de aviso desconocido:", aviso.tipo);
                }
            }
           

        } catch (e) {
            console.error(" Error procesando mensaje:", e);
        }
    });

    socket.on("close", function () { 
        var i = clientes.findIndex(c => c.socket === socket);
        if (i !== -1) {
            console.log(` Cliente desconectado: ${clientes[i].tipo} ${clientes[i].id}`);
            clientes.splice(i, 1); 
        }
    });
});
// ENVÍO A TODOS
function enviarATodos(aviso) { 
    console.log(" Enviando aviso a TODOS:", aviso.texto);
    clientes.forEach(c => {
        if (c.socket.readyState === WebSocket.OPEN) {
            c.socket.send(JSON.stringify({ tipo: "aviso", aviso }));
        }
    });
}

// ENVÍO A SANITARIOS
function enviarASanitarios(aviso) {
    console.log("Enviando aviso a SANITARIOS:", aviso.texto);
    clientes.forEach(c => {
        if (c.tipo === "sanitario" && c.socket.readyState === WebSocket.OPEN) {
            c.socket.send(JSON.stringify({ tipo: "aviso", aviso }));
        }
    });
}
function enviarAPeregrino(idDestino, aviso) {
    console.log(` Enviando aviso INDIVIDUAL a PEREGRINO ${idDestino}:`, aviso.texto);
    clientes.forEach(c => {
        if (c.tipo === "peregrino" && c.id == idDestino && c.socket.readyState === WebSocket.OPEN) {
            c.socket.send(JSON.stringify({ tipo: "aviso", aviso })); 
        }
    });
}
//ENVIO A TODOS LOS PEREGRINOS
function enviarAPeregrinos(aviso){
    console.log("Enviando aviso a Peregrinos: ", aviso.texto);
    clientes.forEach(c=> {
        if(c.tipo) if (c.tipo === "peregrino" && c.socket.readyState === WebSocket.OPEN) {
            c.socket.send(JSON.stringify({ tipo: "aviso", aviso }));
        }
    });
}


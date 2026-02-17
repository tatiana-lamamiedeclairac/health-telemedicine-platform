var datos=[{"id":0.75, "var2":0.75, "var3":0.75}]
var rutas = [
    { id: 1, nombre: "Camino Francés", distancia: 780 },
    { id: 2, nombre: "Camino Portugués", distancia: 620 },
    { id: 3, nombre: "Camino del Norte", distancia: 825 }
];

var etapas = [
    { ruta: 1, orden: 1, origen: "Saint-Jean-Pied-de-Port", destino: "Roncesvalles", dificultad: 7, desnivel: 1400, distancia: 25 },
    { ruta: 1, orden: 2, origen: "Roncesvalles", destino: "Zubiri", dificultad: 5, desnivel: -500, distancia: 21 },
    { ruta: 1, orden: 3, origen: "Zubiri", destino: "Pamplona", dificultad: 4, desnivel: -200, distancia: 20 },
    
    { ruta: 3, orden: 1, origen: "San Sebastián", destino: "Zarautz", dificultad: 6, desnivel: 300, distancia: 22 },
    { ruta: 3, orden: 2, origen: "Zarautz", destino: "Deba", dificultad: 5, desnivel: 400, distancia: 20 },
    { ruta: 3, orden: 3, origen: "Deba", destino: "Markina-Xemein", dificultad: 6, desnivel: 450, distancia: 24 },

    { ruta: 2, orden: 1, origen: "Lisboa", destino: "Alverca do Ribatejo", dificultad: 3, desnivel: 200, distancia: 24 },
    { ruta: 2, orden: 2, origen: "Alverca do Ribatejo", destino: "Azambuja", dificultad: 3, desnivel: 100, distancia: 20 },
    { ruta: 2, orden: 3, origen: "Azambuja", destino: "Santarém", dificultad: 4, desnivel: 300, distancia: 32 }
];

var sanitarios = [
    { id: 1, nombre: "María", apellidos: "Pérez López", login: "maria.perez", password: "secure123" },
    { id: 2, nombre: "Juan", apellidos: "García Fernández", login: "juan.garcia", password: "strongpass" },
    { id: 3, nombre: "Elena", apellidos: "Rodríguez Gómez", login: "elena.rod", password: "mypassword" }
];

var idSanitario = 5;

var peregrinos = [
    { id: 1, nombre: "Carlos", apellidos: "Gómez Ruiz", fecha_nacimiento: new Date("1989-05-15"), genero: "H", altura: 175, peso: 78, codigo_acceso: "CARLOSG123" },
    { id: 2, nombre: "Anna", apellidos: "Müller", fecha_nacimiento: new Date("1995-08-22"), genero: "M", altura: 165, peso: 60, codigo_acceso: "ANNAMU567" },
    { id: 3, nombre: "John", apellidos: "Smith", fecha_nacimiento: new Date("1982-11-10"), genero: "H", altura: 180, peso: 85, codigo_acceso: "JOHNS789" }
];

var viajes = [
    { id: 1, peregrino: 1, ruta: 1, fecha_inicio: new Date("2024-05-10"), fecha_fin: null, etapa_origen: 1, etapa_destino: 2 },
    { id: 2, peregrino: 2, ruta: 2, fecha_inicio: new Date("2024-06-01"), fecha_fin: null, etapa_origen: 1, etapa_destino: 1 },
    { id: 3, peregrino: 3, ruta: 3, fecha_inicio: new Date("2024-07-05"), fecha_fin: null, etapa_origen: 1, etapa_destino: 3 },
    { id: 4, peregrino: 1, ruta: 2, fecha_inicio: new Date("2024-06-10"), fecha_fin: null, etapa_origen: 1, etapa_destino: 3 },
    { id: 5, peregrino: 2, ruta: 1, fecha_inicio: new Date("2024-06-15"), fecha_fin: null, etapa_origen: 1, etapa_destino: 3 }
];

var jornadas = [
    { viaje: 1, etapa: 1, fecha_inicio: new Date("2024-05-11T07:00:00"), fecha_fin: new Date("2024-05-11T17:30:00") },
    { viaje: 1, etapa: 2, fecha_inicio: new Date("2024-05-12T08:00:00"), fecha_fin: new Date("2024-05-12T16:00:00") },
    { viaje: 2, etapa: 1, fecha_inicio: new Date("2024-06-02T09:00:00"), fecha_fin: new Date("2024-06-02T15:30:00") },
    { viaje: 3, etapa: 3, fecha_inicio: new Date("2024-06-15T09:00:00"), fecha_fin: new Date("2024-06-09T15:30:00") },
    { viaje: 4, etapa: 1, fecha_inicio: new Date("2024-06-11T08:00:00"), fecha_fin: new Date("2024-06-11T14:00:00") },
    { viaje: 4, etapa: 2, fecha_inicio: new Date("2024-06-12T09:00:00"), fecha_fin: new Date("2024-06-12T13:30:00") },
    { viaje: 5, etapa: 1, fecha_inicio: new Date("2024-06-16T07:30:00"), fecha_fin: new Date("2024-06-16T15:00:00") }
];

var mensajes = [
    { id: 1, sanitario: null, viaje: 1, texto: "Hoy ha sido una etapa difícil, pero lo logré.", fecha: new Date("2024-05-11T18:00:00"), etapa: 1 },
    { id: 2, sanitario: 2, viaje: 1, texto: "Revisión médica completada. Todo en orden.", fecha: new Date("2024-05-12T19:30:00"), etapa: 2 },
    { id: 3, sanitario: null, viaje: 3, texto: "Conocí a un grupo genial de peregrinos en la ruta.", fecha: new Date("2024-07-06T20:00:00"), etapa: 1 },
    { id: 4, sanitario: 1, viaje: 4, texto: "Recuerda hidratarte bien en esta etapa.", fecha: new Date("2024-06-11T10:00:00"), etapa: 1 },
    { id: 5, sanitario: null, viaje: 4, texto: "Paisajes preciosos hoy en el camino.", fecha: new Date("2024-06-11T18:00:00"), etapa: 1 },
    { id: 6, sanitario: 3, viaje: 5, texto: "Buen ritmo, sigan así.", fecha: new Date("2024-06-16T12:00:00"), etapa: 1 }
];

module.exports.misrutas = rutas;
module.exports.misetapas = etapas;
module.exports.missanitarios = sanitarios;
module.exports.misperegrinos = peregrinos;
module.exports.misviajes = viajes;
module.exports.misjornadas = jornadas;
module.exports.mismensaje = mensajes;
module.exports.miIdSanitario = idSanitario;

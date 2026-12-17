const intervaloMs = 1500;
let contador = 1;

print("Iniciando inserción continua en rsRepuestos... Presioná Ctrl+C para detener.");

while (true) {
  try {
    const res = db.latidos_failover.insertOne({
      seq: contador,
      origen: "insercion-continua.js",
      fecha: new Date()
    });
    print("Insertado seq=" + contador + " | ack=" + res.acknowledged);
    contador++;
  } catch (err) {
    print("Reintentando tras evento de red/elección: " + err.message);
  }
  sleep(intervaloMs);
}

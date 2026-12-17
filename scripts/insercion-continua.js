// ============================================================================
// scripts/insercion-continua.js
// Inserta documentos de prueba de forma continua contra el replica set rsRepuestos
// Uso: mongosh "mongodb://app_repuestos:CambiarPasswordApp123!@127.0.0.1:27017,127.0.0.1:27018/repuestos_express?replicaSet=rsRepuestos&authSource=repuestos_express" --file .\scripts\insercion-continua.js
// Detener con Ctrl + C
// ============================================================================

const dbApp = db.getSiblingDB("repuestos_express");
let contador = 1;

print("Iniciando inserción continua en repuestos_express.latidos_failover...");

while (true) {
  try {
    const doc = {
      secuencia: contador,
      origen: "prueba_failover",
      timestamp: new Date()
    };
    const res = dbApp.latidos_failover.insertOne(doc);
    print(`[OK #${contador}] insertado id=${res.insertedId} a las ${new Date().toISOString()}`);
    contador++;
  } catch (err) {
    print(`[ERROR #${contador}] ${err.message} — reintentando...`);
  }
  sleep(1000);
}

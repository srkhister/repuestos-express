// ============================================================================
// scripts/transaccion.js
// Transacción ACID multi-documento: descuenta stock y registra un pedido
// Ejecuta dos escenarios:
//   1) Éxito -> commitTransaction()
//   2) Fallo provocado -> abortTransaction() (la base queda intacta)
// ============================================================================

const uri = "mongodb://app_repuestos:CambiarPasswordApp123!@127.0.0.1:27017,127.0.0.1:27018/repuestos_express?replicaSet=rsRepuestos&authSource=repuestos_express";
const conn = new Mongo(uri);
const dbMain = conn.getDB("repuestos_express");

function ejecutarEscenario(modo) {
  const session = conn.startSession();
  const dbTx = session.getDatabase("repuestos_express");

  print(`\n==================== ESCENARIO: ${modo.toUpperCase()} ====================`);

  const antesProd = dbMain.productos.findOne({ codigo: "REP-001" }, { _id: 0, codigo: 1, stock: 1 });
  const antesPedidos = dbMain.pedidos.countDocuments({});
  print("ANTES -> stock REP-001:", antesProd ? antesProd.stock : "no encontrado", "| total pedidos:", antesPedidos);

  session.startTransaction({
    readConcern: { level: "local" },
    writeConcern: { w: "majority" }
  });

  try {
    const cantidadSolicitada = 1;

    // 1. Descontar stock dentro de la transacción
    const upd = dbTx.productos.updateOne(
      { codigo: "REP-001", stock: { $gte: cantidadSolicitada } },
      { $inc: { stock: -cantidadSolicitada } }
    );

    if (upd.matchedCount === 0) {
      throw new Error("Stock insuficiente o producto REP-001 inexistente.");
    }

    // 2. Insertar pedido dentro de la transacción
    dbTx.pedidos.insertOne({
      numero: `PED-TX-${Date.now()}`,
      estado: "confirmado",
      total: 14500 * cantidadSolicitada,
      cliente: { nombre: "Taller Test", localidad: "San Martin", tipo: "taller" },
      items: [{ codigo: "REP-001", cantidad: cantidadSolicitada, precio_unitario: 14500 }]
    });

    // 3. Si es escenario de fallo, provocar error antes del commit
    if (modo === "fallo") {
      throw new Error("Fallo simulado a mitad de la transacción para probar abortTransaction().");
    }

    session.commitTransaction();
    print("RESULTADO: commitTransaction() ejecutado con éxito.");
  } catch (error) {
    print("ERROR CAPTURADO:", error.message);
    try {
      session.abortTransaction();
      print("RESULTADO: abortTransaction() ejecutado. Cambios revertidos.");
    } catch (abortErr) {
      print("Nota al abortar:", abortErr.message);
    }
  } finally {
    session.endSession();
  }

  const despuesProd = dbMain.productos.findOne({ codigo: "REP-001" }, { _id: 0, codigo: 1, stock: 1 });
  const despuesPedidos = dbMain.pedidos.countDocuments({});
  print("DESPUÉS -> stock REP-001:", despuesProd ? despuesProd.stock : "no encontrado", "| total pedidos:", despuesPedidos);
}

ejecutarEscenario("exito");
ejecutarEscenario("fallo");

const session = db.getMongo().startSession();
const dbTx = session.getDatabase("repuestos_express");

function ejecutarTransaccion(simularFallo) {
  session.startTransaction({
    readConcern: { level: "local" },
    writeConcern: { w: "majority" }
  });

  try {
    const prod = dbTx.productos.findOne({ codigo: "REP-010" });
    if (!prod || prod.stock < 1) {
      throw new Error("Stock insuficiente para REP-010");
    }

    dbTx.productos.updateOne(
      { _id: prod._id },
      { $inc: { stock: -1 } }
    );

    if (simularFallo) {
      throw new Error("Fallo provocado a mitad de la transacción");
    }

    dbTx.pedidos.insertOne({
      codigo_producto: "REP-010",
      cantidad: 1,
      estado: "confirmado",
      fecha: new Date()
    });

    session.commitTransaction();
    print("Transacción CONFIRMADA (commitTransaction).");
  } catch (e) {
    print("Error en transacción -> ejecutando abortTransaction(): " + e.message);
    session.abortTransaction();
  }
}

print("=== ESCENARIO 1: ÉXITO ===");
ejecutarTransaccion(false);

print("=== ESCENARIO 2: FALLO PROVOCADO ===");
ejecutarTransaccion(true);

session.endSession();

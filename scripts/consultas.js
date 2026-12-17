// ============================================================================
// scripts/consultas.js
// Base: repuestos_express | Usuario de aplicación: app_repuestos
// ============================================================================

const dbApp = db.getSiblingDB("repuestos_express");

print("=== 1. LECTURA: Coincidencia exacta ===");
// Problema de negocio: Listar productos de la categoría "frenos" para armar una promo de taller.
printjson(
  dbApp.productos.find({ categoria: "frenos" }).toArray()
);

print("=== 2. LECTURA: Operadores de comparación ($lt) ===");
// Problema de negocio: Detectar repuestos con stock crítico (menor a 5 unidades) para reponer.
printjson(
  dbApp.productos.find({ stock: { $lt: 5 } }).toArray()
);

print("=== 3. LECTURA: Propiedad anidada con notación de punto ===");
// Problema de negocio: Buscar pedidos de clientes ubicados en "Godoy Cruz" para coordinar reparto local.
printjson(
  dbApp.pedidos.find({ "cliente.localidad": "Godoy Cruz" }).toArray()
);

print("=== 4. LECTURA: Proyección excluyendo _id ===");
// Problema de negocio: Mostrar un catálogo liviano con código, nombre y precio sin exponer el ObjectId interno.
printjson(
  dbApp.productos.find({}, { _id: 0, codigo: 1, nombre: 1, precio: 1 }).toArray()
);

print("=== 5. LECTURA: Filtro sobre lista con $elemMatch ===");
// Problema de negocio: Encontrar pedidos que incluyan algún ítem con cantidad mayor o igual a 3.
printjson(
  dbApp.pedidos.find({
    items: { $elemMatch: { cantidad: { $gte: 3 } } }
  }).toArray()
);

print("=== 6. ESCRITURA: $set (modificar campo existente y agregar propiedad nueva) ===");
// Problema de negocio: Marcar un pedido como "despachado" y registrar datos de logística.
const resSet = dbApp.pedidos.updateOne(
  { estado: "pendiente" },
  {
    $set: {
      estado: "despachado",
      logistica: { canal: "moto_express", actualizadoEn: new Date() }
    }
  }
);
printjson(resSet);

print("=== 7. ESCRITURA: $inc atómico sobre contador numérico ===");
// Problema de negocio: Incrementar en 10 unidades el stock de un repuesto tras recibir remito de fábrica.
const resInc = dbApp.productos.updateOne(
  { codigo: "REP-001" },
  { $inc: { stock: 10 } }
);
printjson(resInc);

print("=== 8. ESCRITURA: Eliminación segura verificada antes con countDocuments ===");
// Problema de negocio: Insertar un pedido de prueba cancelado, verificar con countDocuments y eliminarlo.
dbApp.pedidos.insertOne({
  numero: "PED-TEST-DEL",
  estado: "cancelado_prueba",
  total: 1000,
  cliente: { nombre: "Cliente Prueba", localidad: "San Martin", tipo: "particular" },
  items: [{ codigo: "REP-001", cantidad: 1, precio_unitario: 1000 }]
});

const filtroBorrado = { estado: "cancelado_prueba" };
const coincidenAntes = dbApp.pedidos.countDocuments(filtroBorrado);
print("Documentos que coinciden antes de borrar:", coincidenAntes);
const resDel = dbApp.pedidos.deleteMany(filtroBorrado);
printjson(resDel);

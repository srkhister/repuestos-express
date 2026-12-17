// 1. Lectura - Coincidencia exacta: repuestos de la categoría 'frenos'
print("--- 1. Coincidencia exacta ---");
printjson(db.productos.find({ categoria: "frenos" }).toArray());

// 2. Lectura - Operador de comparación ($lt): productos con stock menor a 10 para reposición
print("--- 2. Comparación ($lt) ---");
printjson(db.productos.find({ stock: { $lt: 10 } }).toArray());

// 3. Lectura - Propiedad anidada: discos ventilados mediante ficha_tecnica.ventilado
print("--- 3. Propiedad anidada ---");
printjson(db.productos.find({ "ficha_tecnica.ventilado": true }).toArray());

// 4. Lectura - Proyección excluyendo _id: código, nombre y precio sin _id
print("--- 4. Proyección sin _id ---");
printjson(db.productos.find({}, { _id: 0, codigo: 1, nombre: 1, precio: 1 }).toArray());

// 5. Lectura - Filtro en lista con $all: compatible con 'Cronos' y 'Argo'
print("--- 5. Lista con $all ---");
printjson(db.productos.find({ compatibilidades: { $all: ["Cronos", "Argo"] } }).toArray());

// 6. Escritura - $set: modificar un campo existente y agregar uno nuevo
print("--- 6. Actualización con $set ---");
printjson(db.productos.updateOne({ codigo: "REP-009" }, { $set: { precio: 12500, revisado: true } }));

// 7. Escritura - $inc: actualización atómica sobre contador numérico (stock)
print("--- 7. Actualización atómica con $inc ---");
printjson(db.productos.updateOne({ codigo: "REP-008" }, { $inc: { stock: -1 } }));

// 8. Escritura - Eliminación segura: verificar antes y borrar con criterio estricto
print("--- 8. Verificación previa y deleteOne ---");
print("Coincidencias previas:", db.productos.countDocuments({ codigo: "REP-TEST-BORRAR" }));
printjson(db.productos.deleteOne({ codigo: "REP-TEST-BORRAR" }));

# Repuestos Express - Proyecto Integrador NoSQL (Bases de Datos III)

## 1. Presentacion

### Contexto y problema que resuelve
**Repuestos Express** gestiona el catalogo de repuestos automotores y los pedidos de clientes (talleres mecanicos y particulares) sobre la base `repuestos_express` en **MongoDB**, respaldada por un replica set, transacciones multi-documento y control de acceso por roles.

### Justificacion del enfoque NoSQL
- Cada repuesto tiene atributos tecnicos distintos segun su categoria (`frenos`, `suspension`, `refrigeracion`) sin requerir columnas vacias.
- Agrupa subdocumentos de lectura conjunta (`ficha_tecnica`, `cliente`, `entrega`, `items`) y mantiene referencias hacia `productos` mediante `producto_id`.

## 2. Modelo de datos

La base `repuestos_express` utiliza `productos.json` y `pedidos.json` (10 documentos cada una).

### Coleccion `productos`
- `_id` (`ObjectId`): identificador unico.
- `codigo` (`String`): codigo del repuesto (`REP-001`, etc.).
- `nombre` (`String`): nombre comercial.
- `categoria` (`String`): categoria del repuesto.
- `precio` (`Number`): precio unitario.
- `stock` (`Number`): unidades disponibles.
- `descuento_pct` (`Number`, opcional): porcentaje de descuento promocional.
- `ficha_tecnica` (`Object`): atributos tecnicos especificos.
- `compatibilidades` (`Array<String>`): modelos compatibles.

### Coleccion `pedidos`
- `_id` (`ObjectId`): identificador unico.
- `numero` (`String`): numero de pedido.
- `estado` (`String`): estado del pedido (`confirmado`, `pendiente`, `despachado`).
- `total` (`Number`): importe total.
- `cliente` (`Object`): datos del cliente (`nombre`, `localidad`, `tipo`).
- `items` (`Array<Object>`): detalle de items (`producto_id`, `cantidad`, `precio_unitario`).
- `entrega` (`Object`): datos de entrega (`modalidad`, `zona`, `costo_envio`).

### Anidar o referenciar y patrones de acceso
- Se anidan `ficha_tecnica`, `cliente`, `entrega` e `items` porque se leen junto con el documento principal.
- Se referencia `productos` desde `items[].producto_id` para evitar duplicar el catalogo completo y actualizar el stock de forma centralizada.
- Los conjuntos de datos de 10 documentos incluyen variaciones entre documentos (como `descuento_pct` opcional, distintas fichas tecnicas y distinta cantidad de items).

## 3. Cambios en el modelo

Se unificaron nombres y estructuras de campos (como `cliente.localidad` y `items`) para mantener coherencia con las consultas MQL y la transaccion de descuento de stock y registro de pedidos.

## 4. Arquitectura

El replica set **`rsRepuestos`** opera con tres instancias locales, autenticacion interna mediante `keyFile` y autorizacion habilitada:
- Primario (`127.0.0.1:27017`): recibe escrituras y coordina la replicacion.
- Secundario (`127.0.0.1:27018`): replica datos y es candidato a primario.
- Arbitro (`127.0.0.1:27019`): aporta voto para el quorum sin almacenar datos.

![Arquitectura rsRepuestos](docs/img/arquitectura-rsrepuestos.png)
*Que muestra y que demuestra:* Muestra los nodos `27017`, `27018` y `27019` de `rsRepuestos`; demuestra la topologia con quorum y tolerancia a fallos.

## 5. Puesta en marcha

Reemplazar `<PASSWORD_ADMIN>` y `<PASSWORD_APP>` por las credenciales locales sin subir secretos al repositorio:
1. Preparar `keyFile` fuera del repo y configurar `replication.replSetName: rsRepuestos`, `security.authorization: enabled` y `security.keyFile` en los tres nodos.
2. Iniciar los tres procesos `mongod` en sus respectivos puertos (`27017`, `27018`, `27019`).
3. Inicializar `rsRepuestos` y crear `adminUser` (`root` en `admin`) y `app_repuestos` (`readWrite` en `repuestos_express`).
4. Importar `productos.json` y `pedidos.json` con `mongoimport`.
5. Ejecutar `scripts/consultas.js` y `scripts/transaccion.js` con `app_repuestos`.

## 6. Consultas MQL

Todas las consultas estan en `scripts/consultas.js` y se ejecutan con `app_repuestos` sobre `repuestos_express`:
1. Lectura por coincidencia exacta (`categoria: "frenos"`).
2. Lectura con operador de comparacion (`stock: { $lt: 5 }`).
3. Lectura sobre propiedad anidada (`"cliente.localidad": "Godoy Cruz"`).
4. Lectura con proyeccion excluyendo `_id` (`{ _id: 0, codigo: 1, nombre: 1, precio: 1 }`).
5. Lectura sobre arreglo con `$elemMatch` (`items: { $elemMatch: { cantidad: { $gte: 3 } } }`).
6. Escritura con `$set` para actualizar `estado` y agregar `logistica`.
7. Escritura con `$inc` atomico sobre `stock` de `REP-001`.
8. Escritura con `countDocuments` previo y `deleteMany` para eliminacion verificada.

![Consultas MQL](docs/img/consultas-mql.png)
*Que muestra y que demuestra:* Muestra la ejecucion de lecturas y escrituras MQL; demuestra filtros, proyecciones, operadores de arreglo y actualizaciones atomicas.

## 7. Bitacora del failover

1. Ejecucion continua de `scripts/insercion-continua.js` escribiendo en `repuestos_express.latidos_failover` con `27017` como primario.
2. Detencion del nodo `27017` y eleccion automatica de `27018` como nuevo primario con apoyo del arbitro `27019`.
3. Continuidad operativa durante el failover y recuperacion del nodo `27017` al volver a levantarlo.

![Bitacora de failover](docs/img/failover-insercion.png)
*Que muestra y que demuestra:* Muestra la insercion continua y el estado de los miembros de `rsRepuestos`; demuestra la continuidad ante caida del primario.

## 8. Transaccion ACID

`scripts/transaccion.js` descuenta `stock` en `productos` y registra un documento en `pedidos` dentro de una sesion transaccional:
- Con `commitTransaction()` persisten ambos cambios.
- Ante un fallo previo al commit, `abortTransaction()` revierte los cambios y deja `stock` y cantidad de pedidos sin alterar.

![Transaccion ACID](docs/img/transaccion-acid.png)
*Que muestra y que demuestra:* Muestra los valores de `ANTES` y `DESPUES` en escenarios de exito y fallo; demuestra atomicidad y rollback multi-documento.

## 9. Reporte de seguridad

- `adminUser` (`root` en `admin`) para administracion y `app_repuestos` (`readWrite` en `repuestos_express`) bajo minimo privilegio.
- El acceso sin credenciales es rechazado (`Command find requires authentication`) y `app_repuestos` no ejecuta comandos administrativos en `admin`.
- `security.authorization: enabled` y `security.keyFile` protegen frente a servidores expuestos sin autenticacion y restringen la union al replica set.

![Seguridad y autenticacion](docs/img/seguridad-acceso.png)
*Que muestra y que demuestra:* Muestra el rechazo de acceso no autenticado y la separacion de roles; demuestra que la autenticacion y el minimo privilegio estan activos.

## 10. Conclusiones

El diseno documental, las consultas MQL, las transacciones ACID, el replica set y la seguridad por roles trabajan en conjunto para mantener la integridad y disponibilidad de los datos. Como mejoras futuras se pueden sumar validadores JSON Schema, indices compuestos para consultas frecuentes y pruebas automatizadas.

# Repuestos Express — Clúster Replica Set y Operaciones en MongoDB

## 1. Descripción del proyecto y dominio
Sistema de gestión de catálogo y pedidos de repuestos automotores (`repuestos_express`) respaldado por un clúster Replica Set de alta disponibilidad (`rsRepuestos`) con autenticación, roles de acceso, consultas MQL, pruebas de *failover* y transacciones ACID multi-documento.

## 2. Arquitectura del clúster (`rsRepuestos`)
Clúster compuesto por 3 nodos:
- Nodo primario/secundario (`127.0.0.1:27017`)
- Nodo secundario/primario (`127.0.0.1:27018`)
- Nodo árbitro (`127.0.0.1:27019`, `arbiterOnly: true`) para desempate de votaciones

![Arquitectura y estado del clúster](docs/img/arquitectura-rsrepuestos.png)
- **Qué muestra:** La configuración de los miembros del *replica set* y el estado del clúster.
- **Qué demuestra:** La topología de 3 nodos con un árbitro que garantiza quórum y elecciones sin almacenar réplicas completas de datos.

## 3. Modelo de datos, esquema y seguridad (RBAC)
Bases y colecciones de `repuestos_express` (`productos`, `pedidos`, etc.), usuarios con autenticación (`admin` y `app_repuestos`) y restricción de privilegios según rol.

![Estado administrador](docs/img/auth-admin-status.png)
- **Qué muestra:** Verificación de autenticación y estado con usuario administrador.
- **Qué demuestra:** Que el acceso administrativo está protegido y requiere credenciales válidas.

![Estado usuario de aplicación](docs/img/seguridad-app-repuestos-status.png)
- **Qué muestra:** Conexión y estado del usuario `app_repuestos` sobre `repuestos_express`.
- **Qué demuestra:** Que la aplicación opera con su propio usuario acotado a la base del negocio.

![Control de acceso y seguridad](docs/img/seguridad-acceso.png)
- **Qué muestra:** Comportamiento frente a operaciones/accesos restringidos.
- **Qué demuestra:** Que el control de acceso bloquea acciones fuera del alcance del rol.

## 4. Consultas MQL (`scripts/consultas.js`)
Batería de consultas de lectura, filtrado, proyección, límite, actualización y verificación ejecutadas en `mongosh`.

![Consulta 1](docs/img/consulta1.png)
- **Qué muestra:** Resultado de la consulta 1 en `mongosh`.
- **Qué demuestra:** Filtrado y proyección de documentos en la colección.

![Consulta 2](docs/img/consulta2.png)
- **Qué muestra:** Resultado de la consulta 2.
- **Qué demuestra:** Búsqueda por criterios específicos del catálogo.

![Consulta 2 (detalle)](docs/img/consulta2-1.png)
- **Qué muestra:** Salida complementaria de la consulta 2.
- **Qué demuestra:** Verificación de campos y estructura de los documentos devueltos.

![Consulta 3](docs/img/consulta3.png)
- **Qué muestra:** Resultado de la consulta 3.
- **Qué demuestra:** Aplicación de condiciones y operadores MQL sobre los datos.

![Consulta 4](docs/img/consulta4.png)
- **Qué muestra:** Resultado de la consulta 4.
- **Qué demuestra:** Lectura y evaluación de atributos en el conjunto de datos.

![Consulta 5](docs/img/consulta5.png)
- **Qué muestra:** Resultado de la consulta 5.
- **Qué demuestra:** Recuperación de registros según criterios definidos en `scripts/consultas.js`.

![Consulta 6](docs/img/consulta6.png)
- **Qué muestra:** Resultado de actualización con `$set` (`matchedCount` / `modifiedCount`).
- **Qué demuestra:** Modificación controlada de campos existentes sin sobrescribir todo el documento.

![Consulta 7](docs/img/consulta7.png)
- **Qué muestra:** Resultado de la consulta 7 / actualización.
- **Qué demuestra:** Consistencia de los cambios aplicados en la base.

![Consulta 8](docs/img/consulta8.png)
- **Qué muestra:** Resultado de la consulta 8 / verificación posterior.
- **Qué demuestra:** Validación final del estado de los documentos tras las operaciones.

![Consulta de productos con límite](docs/img/consulta-productos-limit.png)
- **Qué muestra:** Consulta sobre `productos` aplicando límite de resultados.
- **Qué demuestra:** Paginación/acotamiento de respuestas en consultas de catálogo.

## 5. Puesta en marcha desde cero
Pasos para levantar el entorno y ejecutar los scripts de forma reproducible:

1. Ubicar `mongosh.exe` y `mongod.exe` en el equipo:
   `$msh = "C:\Users\Alejo\AppData\Local\Programs\mongosh\mongosh.exe"`
   `$mongod = "C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe"`
2. Iniciar los 3 nodos del *replica set* (`27017`, `27018` y `27019`) usando sus respectivos archivos `.conf` en consolas separadas:
   `& $mongod --config "C:\mongo-rs\repuestos-express\n1.conf"`
   `& $mongod --config "C:\mongo-rs\repuestos-express\n2.conf"`
   `& $mongod --config "C:\mongo-rs\repuestos-express\arb.conf"`
3. Ejecutar los scripts del repositorio contra `rsRepuestos` reemplazando `<password>` por la contraseña configurada:
   `& $msh "mongodb://app_repuestos:<password>@127.0.0.1:27017,127.0.0.1:27018/repuestos_express?authSource=repuestos_express&replicaSet=rsRepuestos" --file ".\scripts\consultas.js"`

## 6. Pruebas de *failover* y alta disponibilidad (`scripts/insercion-continua.js`)
Simulación de caída del nodo primario mientras se ejecutan escrituras continuas con `ack=true` y reintentos automáticos del cliente.

![Caída del nodo primario y reintentos](docs/img/caidaDelNodoPrimario1.png)
- **Qué muestra:** Escrituras continuas (`ack=true`) seguidas de reintento ante la caída de un nodo.
- **Qué demuestra:** Resiliencia del *driver*/*mongosh* y continuidad operativa frente a una caída de nodo.

![Traspaso del primario](docs/img/TraspasoDelPrimario.png)
- **Qué muestra:** Elección y promoción de un nuevo `PRIMARY` manteniendo el *replica set* operativo.
- **Qué demuestra:** *Failover* automático con quórum conservado.

## 7. Transacciones ACID (`scripts/transaccion.js`)
Prueba de atomicidad, consistencia, aislamiento y durabilidad al descontar stock de `REP-010` y registrar un pedido en dos escenarios: éxito (`commitTransaction()`) y fallo provocado (`abortTransaction()`).

![Estado previo de la transacción ACID](docs/img/pruebaACID1-0.png)
- **Qué muestra:** Stock inicial de `REP-010` (`stock: 6`) y cantidad de pedidos previa (`12`).
- **Qué demuestra:** El punto de partida exacto antes de ejecutar ambas transacciones.

![Ejecución ACID y estado posterior](docs/img/pruebaACID1.png)
- **Qué muestra:** Confirmación del primer escenario (`commitTransaction()`), reversión del segundo (`abortTransaction()`) y estado final (`stock: 5`, `Total pedidos despues: 13`).
- **Qué demuestra:** Que los cambios se aplican como una unidad indivisible y que un error a mitad del flujo revierte por completo la segunda operación sin dejar datos corruptos.

## 8. Problemas encontrados y soluciones
- **`BSONError: Invalid UTF-8 string in BSON document` al listar `rs.status()` en Windows:** se resolvió consultando campos puntuales mediante `db.hello()` y `rs.conf()`.
- **Caída o detención de nodos durante pruebas de *failover* (`ECONNREFUSED`):** se verificó el nodo activo antes de consultar y se volvieron a levantar `n1.conf` / `n2.conf` para restaurar los 3 nodos.

## 9. Limitaciones y mejoras futuras
- Entorno ejecutado en localhost sobre una única máquina con 3 puertos; en producción conviene distribuir nodos en hosts/máquinas independientes.
- Automatizar el levantamiento de servicios y la limpieza de datos de prueba para entornos de CI/CD.

## 10. Conclusiones
El clúster `rsRepuestos` con autenticación, roles, consultas MQL, *failover* automático y transacciones ACID permite sostener operaciones críticas de inventario y pedidos con alta disponibilidad e integridad de datos.

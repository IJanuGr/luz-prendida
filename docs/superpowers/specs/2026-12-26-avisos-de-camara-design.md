# Avisos de la cámara

Fecha: 26 de diciembre de 2026. Estado: propuesta. Se aprueba al aceptar el pull request.

## Para qué

Una cámara vio algo raro en lo de Elsa y nadie se enteró hasta muchas horas después. Acá, cuando la cámara detecta algo, le suena a la hija. Ella mira el clip y decide. Si no contesta, le suena al siguiente. **Una alarma nunca se apaga sola.**

## Qué hace y qué no

- No detecta caídas. La detección la hace la cámara o su nube. Nosotros recibimos el aviso y nos ocupamos de que alguien responda.
- No llama sola a la ambulancia. Muestra el número y un botón para llamar.
- No reemplaza a una persona. Si la cámara no detecta, no hay aviso, y eso se le dice a la familia antes de empezar.

## Lo que sería un fracaso aunque ande

- Que un aviso se pierda sin que nadie lo sepa.
- Que la familia crea que la cámara mira, y esté desconectada.
- Que alguien abra el aviso, se distraiga y nadie vaya.
- Que vea el clip una persona a la que Elsa le dijo que no.
- Que un mensaje de WhatsApp cuente qué pasó.

## A quién le suena y cuándo

Los contactos y su orden los pone la familia. Cada vuelta es un mensaje con enlace y una llamada.

| Minuto | A quién |
| --- | --- |
| 0 | Al primer contacto |
| 2 | Otra vez al primero |
| 5 | Se suma el segundo |
| 8 | A todos, y coordinación se entera |
| Después | A todos cada 5 minutos. Pasada la media hora, cada 15 |

- **Yo me ocupo.** Deja de sonar para los demás, y se les avisa quién la tomó. Abrir el enlace no alcanza: hay que tocar el botón.
- **No puedo.** Pasa al siguiente en el momento. Si nadie puede, coordinación se entera en el acto.
- **Necesito ayuda.** Coordinación se entera en el acto. La alarma sigue abierta.
- **Está bien** o **Fue falsa alarma.** La cierra, y se les avisa a los que les sonó.
- Si a los 10 minutos quien la tomó no la cerró, le vuelve a sonar y coordinación se entera.
- Si la cámara detecta otra cosa con la alarma tomada, le vuelve a sonar a quien la tiene, como mucho cada 2 minutos.
- Si detecta otra cosa y ya no queda a quién sonarle, coordinación se entera de nuevo.
- Coordinación la puede tomar y cerrar, igual que un contacto. En su página ve a quién llamar.
- Sin contactos cargados, coordinación se entera en el minuto 0.
- Suena igual de noche.

## Una sola alarma por persona

Si la cámara manda diez avisos en un minuto, o avisan dos cámaras, es una sola alarma con diez detecciones. El mismo aviso repetido no cuenta dos veces.

## La cámara muda

Una cámara desconectada es peor que no tener cámara, porque da una tranquilidad falsa. El puente manda un latido cada 5 minutos. A los 30 minutos sin noticias se le avisa al primer contacto, una vez, y se le avisa cuando vuelve. Una detección también cuenta como latido. Si los que estuvimos apagados fuimos nosotros, esperamos 30 minutos antes de echarle la culpa a la cámara.

## El clip

- El aviso no espera al video. Suena primero y el clip llega después.
- Lo ven solo los contactos con permiso de Elsa. Coordinación no lo ve.
- Se abre con una dirección que dura 5 minutos. Queda anotado quién lo abrió y cuándo. El permiso se mira en ese momento: si Elsa lo saca, deja de verse en el acto.
- Si el depósito de los clips es público, el servidor no guarda ninguno. El aviso sale igual.
- Se borra a los 7 días.
- La base no acepta cámaras en el baño ni en el dormitorio, ni una cámara sin la fecha en que Elsa dio permiso.

## El enlace

Uno por persona y por alarma, firmado. Vence a los 7 días o cuando esa persona sale de la lista. Quien lo tiene puede contestar por ella, así que la página pide no reenviarlo. No necesita clave: a esa hora nadie se acuerda de una clave.

Abrirlo no cambia nada, porque WhatsApp abre los enlaces solo para armar la vista previa.

## La puerta de entrada

`POST /camara`, un pedido firmado con la llave de esa cámara.

| Encabezado | Qué lleva |
| --- | --- |
| `x-camara` | El id de la cámara |
| `x-momento` | Segundos desde 1970. Vale 5 minutos |
| `x-firma` | HMAC-SHA256 en hexadecimal de `momento.cuerpo`, con la llave de la cámara |

La llave de cada cámara sale del secreto del servidor y su id (`llaveDeCamara`). No se guarda en la base. Si se filtra una, se da de baja esa cámara y se carga de nuevo con otro id.

| Cuerpo | Cuándo |
| --- | --- |
| `{"tipo":"deteccion","evento":"id del proveedor","a":"2027-01-12T19:42:00Z"}` | Detectó algo. Contesta con el enlace para subir el clip |
| `{"tipo":"clip","evento":"el mismo id"}` | El clip ya subió |
| `{"tipo":"latido"}` | Sigue ahí |

Si la hora viene rota o del futuro, vale la de llegada: una hora mala no es motivo para no avisar.

El puente repite el pedido con el mismo `evento` hasta recibir un 200. Tuya y EZVIZ avisan por su nube con su propio formato: cuando se elija la cámara, se escribe un traductor a este contrato.

## Que no se pierda nada

- El cambio de estado y los mensajes que hay que mandar se guardan juntos, en una transacción. Si se corta la luz en el medio, quedan los dos o ninguno.
- Un mensaje que falla se reintenta a los 10, 20 y 40 segundos. Al cuarto intento, coordinación se entera. A coordinación se le reintenta siempre.
- Si el reloj estuvo parado, al volver suena la vuelta que corresponde a esa hora, una sola vez.
- Antes de mandar se mira si todavía hace falta: si alguien ya la tomó, no se llama a nadie más.
- `GET /salud` da error si el reloj se paró o hay un mensaje trabado hace más de 2 minutos. Un monitor de afuera lo mira cada minuto. Sin ese monitor, esto no se usa con una familia.

## Qué queda para después

- Mandar de verdad por WhatsApp y teléfono: tarea 7. Hasta entonces el servidor arranca solo en modo de prueba.
- El traductor de la marca de cámara que se elija.
- Pausar la cámara un rato.
- Cambiar contactos y permisos desde la app: tarea 5.
- Que cada familia lea lo suyo desde la app: tarea 2. Hasta entonces la base no le muestra nada a nadie que no sea el servidor.
- Borrar una familia: primero sus clips del depósito, después sus datos.
- Qué hace coordinación de madrugada. Hoy el aviso le llega igual, pero nadie prometió que haya alguien despierto.

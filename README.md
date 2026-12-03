# Steam Cache

Caché de Steam para la red de casa, en el home server. Cuando un PC descarga o actualiza un juego, la primera vez se
baja de internet y se guarda en el disco externo; las siguientes (otro PC, una reinstalación) se sirven desde el
server a velocidad de red local.

- **lancache** ([lancachenet/monolithic](https://lancache.net/docs/containers/monolithic/)): la caché, en los puertos
  80 y 443 del server. Guarda hasta 500 GB en `/mnt/localtube/lancache/cache` y borra lo más antiguo al pasar de ahí o
  cuando el disco tiene menos de 20 GB libres.
- **prefill** ([Steam Lancache Prefill](https://tpill90.github.io/steam-lancache-prefill/)): descarga a través de la
  caché los juegos elegidos, para que ellos y sus actualizaciones ya estén en el server cuando un PC los pida. Solo
  corre cuando se lanza a mano (el botón **Download now** del dashboard o `./scripts/prefill.sh`); no hay descargas
  programadas.

El dashboard del home server lo muestra en **Games > Steam**.

## Instalación en el server

```bash
cd ~/home-server
git clone git@github.com:dnielpy/steam-cache.git
cd steam-cache
cp .env.production.example .env.production
# La carpeta del disco externo, una vez (es de root):
sudo mkdir -p /mnt/localtube/lancache && sudo chown "$USER" /mnt/localtube/lancache
./scripts/update.sh          # descarga las imágenes y arranca la caché
./scripts/install-service.sh # el prefill como servicio systemd --user, para el botón del dashboard
```

`install-service.sh` instala `steam-prefill.service` sin timer: el servicio solo se ejecuta cuando se lanza. Para
que el botón funcione sin una sesión abierta, `loginctl show-user $USER -p Linger` tiene que decir `yes`
(si no: `sudo loginctl enable-linger $USER`).

Las actualizaciones posteriores van por el CI/CD del dashboard, como los demás proyectos (`scripts/update.sh`).

## Usar la caché desde un PC con Windows

Steam usa una caché local cuando `lancache.steamcontent.com` resuelve a una IP privada. Sin tocar el router, basta
con añadir esta línea al archivo `C:\Windows\System32\drivers\etc\hosts` (abrir el Bloc de notas como
administrador):

```
192.168.20.197 lancache.steamcontent.com
```

`192.168.20.197` es la IP del server por cable. Después, cerrar Steam del todo y volver a abrirlo.

Para comprobarlo, en `C:\Program Files (x86)\Steam\logs\content_log.txt` tiene que aparecer, al empezar una descarga,
una línea con `Enabling local content cache at '192.168.20.197'`. La primera descarga de un juego va a la velocidad
de internet (se está guardando); la segunda, desde otro PC o tras desinstalarlo, va a la velocidad de la red local.

## Prefill: login de Steam y elección de juegos

La primera vez hay que iniciar sesión en Steam y elegir los juegos, en una terminal del server (es interactivo: pide
usuario, contraseña y el código de Steam Guard, y luego muestra la biblioteca para marcar los juegos):

```bash
cd ~/home-server/steam-cache
docker compose -f docker-compose.prod.yml --env-file .env.production run --rm prefill select-apps
```

El login y la lista de juegos se guardan en `/mnt/localtube/lancache/prefill-config` (la lista en
`selectedAppsToPrefill.json`). Para cambiar los juegos, se vuelve a ejecutar el mismo comando.

Para ver los juegos elegidos y su tamaño:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production run --rm -T prefill select-apps status --no-ansi
```

Desde **Games > Steam** en el dashboard se ve toda la biblioteca, se marcan y desmarcan los juegos, se descargan
todos los elegidos o uno solo, y se cancela la descarga en curso, con su progreso y velocidad en vivo. Desde una
terminal del server, `./scripts/prefill.sh` descarga todos los elegidos. Solo descarga lo que haya cambiado desde la
última vez. Su salida queda en `/mnt/localtube/lancache/prefill-logs/` (se borran a los 30 días) y el resultado de la
última ejecución en `/mnt/localtube/lancache/prefill-status.json`.

`scripts/prefill.sh` lee lo que tiene que hacer de `prefill-request.json` (lo escribe el dashboard): descargar todos
los elegidos, solo algunos juegos (cambia la selección mientras corre y la deja como estaba al acabar o al cancelarse)
o escanear la biblioteca (`prefill --all --no-download --debug`: lista los juegos y lo que falta por descargar, sin
descargar nada).

## Plan B: lancache-dns para toda la red

El archivo hosts hay que ponerlo en cada PC y solo cubre Steam. Para que lo use cualquier equipo de la red sin
tocarlo (consolas incluidas) y para otras tiendas (Epic, Battle.net, etc.), se puede añadir
[lancache-dns](https://lancache.net/docs/containers/dns/) a este compose, publicado solo en la IP del cable
(`192.168.20.197:53`, para no chocar con systemd-resolved en 127.0.0.53), con `USE_GENERIC_CACHE=true` y
`LANCACHE_IP=192.168.20.197`, y poner `192.168.20.197` como DNS en el DHCP del router. Antes hay que fijar la IP
del server (reserva en el router), porque si cambia, toda la red se queda sin DNS.

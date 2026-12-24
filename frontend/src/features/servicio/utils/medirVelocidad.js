import { aMbps, mediana } from './velocidad.js';

// Servicio público de medición de Cloudflare: entrega y recibe datos de relleno.
const BAJAR = 'https://speed.cloudflare.com/__down';
const SUBIR = 'https://speed.cloudflare.com/__up';

const TROZO_BAJADA = 25_000_000;
const TROZO_SUBIDA = 16_000_000;
// Una conexión tarda en tomar velocidad: ese arranque no se cuenta.
const ARRANQUE_MS = 1500;
// Cada parte termina al llegar al tiempo o a los datos, lo que pase primero.
const BAJADA = { conexiones: 4, ms: 8000, bytes: 250_000_000 };
const SUBIDA = { conexiones: 3, ms: 7000, bytes: 100_000_000 };
export const MB_MAXIMOS = (BAJADA.bytes + SUBIDA.bytes) / 1_000_000;

/** Suma lo transferido y da la velocidad sin contar el arranque. */
const crearContador = (limite, alAvanzar) => {
  let inicio = null;
  let base = null;
  let total = 0;
  let ultimoAviso = 0;

  const velocidad = () => {
    const desde = base || { t: inicio, total: 0 };
    return aMbps(total - desde.total, performance.now() - desde.t);
  };

  return {
    hayDatos: () => total > 0,
    velocidad,
    /** Devuelve false cuando ya hay datos suficientes. */
    sumar(bytes) {
      const ahora = performance.now();
      if (inicio === null) inicio = ahora;
      total += bytes;
      const van = ahora - inicio;
      if (!base && van >= ARRANQUE_MS) base = { t: ahora, total };
      if (van > 400 && ahora - ultimoAviso > 200) {
        ultimoAviso = ahora;
        alAvanzar(velocidad());
      }
      return van < limite.ms && total < limite.bytes;
    },
  };
};

/**
 * Corre `transferir` por varias conexiones a la vez hasta completar la medida.
 * `transferir(senal, sumar)` mueve un trozo y va contando los bytes.
 */
const medir = async (limite, transferir, senal, alAvanzar) => {
  const contador = crearContador(limite, alAvanzar);
  const corte = new AbortController();
  let completa = false;
  const terminar = () => {
    completa = true;
    corte.abort();
  };
  const cancelar = () => corte.abort();
  senal.addEventListener('abort', cancelar);
  // Si la conexión se queda quieta no llegan más datos que contar: se corta igual.
  const reloj = setTimeout(terminar, limite.ms + 3000);
  const sumar = (bytes) => {
    if (!completa && !contador.sumar(bytes)) terminar();
  };
  const trabajar = async () => {
    while (!completa) await transferir(corte.signal, sumar);
  };

  try {
    await Promise.all(Array.from({ length: limite.conexiones }, trabajar));
  } catch (error) {
    // Al completar la medida se cortan las transferencias en curso: eso no es un fallo.
    if (!completa || senal.aborted) throw error;
  } finally {
    clearTimeout(reloj);
    senal.removeEventListener('abort', cancelar);
    corte.abort();
  }
  if (!contador.hayDatos()) throw new Error('No llegó ningún dato.');
  return contador.velocidad();
};

const exigirBien = (estado) => {
  if (estado < 200 || estado > 299) throw new Error(`El servidor de medición respondió ${estado}.`);
};

const bajar = async (senal, sumar) => {
  const respuesta = await fetch(`${BAJAR}?bytes=${TROZO_BAJADA}`, { signal: senal, cache: 'no-store' });
  exigirBien(respuesta.status);
  const lector = respuesta.body.getReader();
  for (;;) {
    const { done, value } = await lector.read();
    if (done) return;
    sumar(value.length);
  }
};

// fetch no dice cuánto lleva subido; XMLHttpRequest sí.
const crearSubida = () => {
  const relleno = new Blob([new Uint8Array(TROZO_SUBIDA)]);
  return (senal, sumar) =>
    new Promise((resolver, rechazar) => {
      const peticion = new XMLHttpRequest();
      let contados = 0;
      const cortar = () => peticion.abort();
      const acabar = (accion) => () => {
        senal.removeEventListener('abort', cortar);
        accion();
      };
      peticion.open('POST', SUBIR);
      peticion.upload.onprogress = (e) => {
        sumar(e.loaded - contados);
        contados = e.loaded;
      };
      peticion.onload = acabar(() => {
        try {
          exigirBien(peticion.status);
          resolver();
        } catch (error) {
          rechazar(error);
        }
      });
      peticion.onerror = acabar(() => rechazar(new Error('Se cortó la conexión.')));
      peticion.onabort = acabar(() => rechazar(new DOMException('Medición cortada', 'AbortError')));
      senal.addEventListener('abort', cortar);
      peticion.send(relleno);
    });
};

// Lo que tardó el servidor en preparar la respuesta no es culpa de la conexión.
const tiempoDelServidor = (respuesta) =>
  Math.max(0, ...[...(respuesta.headers.get('server-timing') || '').matchAll(/cfSpeed\w+;dur=([\d.]+)/g)].map((m) => Number(m[1])));

const medirRespuesta = async (senal) => {
  const tiempos = [];
  for (let i = 0; i < 7; i += 1) {
    const inicio = performance.now();
    const respuesta = await fetch(`${BAJAR}?bytes=0`, { signal: senal, cache: 'no-store' });
    exigirBien(respuesta.status);
    await respuesta.arrayBuffer();
    const ms = performance.now() - inicio - tiempoDelServidor(respuesta);
    // El primer viaje abre la conexión y tarda más: no cuenta.
    if (i > 0) tiempos.push(Math.max(1, ms));
  }
  return mediana(tiempos);
};

/**
 * Mide de verdad la conexión de este aparato. `alAvanzar` recibe los valores a
 * medida que salen: { fase, respuesta, bajada, subida }. Se cancela con `senal`.
 */
export const medirVelocidad = async ({ senal, alAvanzar }) => {
  const valores = {};
  const avisar = (fase, cambios) => {
    Object.assign(valores, cambios);
    alAvanzar({ fase, ...valores });
  };
  avisar('respuesta');
  const respuesta = await medirRespuesta(senal);
  avisar('bajada', { respuesta });
  const bajada = await medir(BAJADA, bajar, senal, (mbps) => avisar('bajada', { bajada: mbps }));
  avisar('subida', { bajada });
  const subida = await medir(SUBIDA, crearSubida(), senal, (mbps) => avisar('subida', { subida: mbps }));
  avisar(null, { subida });
  return { respuesta, bajada, subida };
};

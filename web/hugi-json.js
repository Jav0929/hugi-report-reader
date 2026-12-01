"use strict";

(() => {
  // JSON.parse comprueba la sintaxis, pero si una propiedad se repite conserva
  // únicamente su último valor. Cada documento importado admite una sola
  // declaración de cada campo por objeto.
  function leerDocumento(texto) {
    const valor = JSON.parse(texto);
    const objetos = [];
    for (let i = 0; i < texto.length; i += 1) {
      const c = texto[i];
      if (c === "{" || c === "[") {
        objetos.push(c === "{" ? new Set() : null);
      } else if (c === "}" || c === "]") {
        objetos.pop();
      } else if (c === '"') {
        const inicio = i;
        i += 1;
        while (texto[i] !== '"') {
          if (texto[i] === "\\") i += 1;
          i += 1;
        }
        let siguiente = i + 1;
        while (siguiente < texto.length && /\s/.test(texto[siguiente])) siguiente += 1;
        if (texto[siguiente] !== ":") continue;
        const clave = JSON.parse(texto.slice(inicio, i + 1));
        const usadas = objetos[objetos.length - 1];
        if (usadas.has(clave)) {
          const campo = ["entorno", "entornoId"].includes(clave) ? " «" + clave + "»" : "";
          throw new Error("El documento tiene un campo repetido" + campo + ". Aporta una sola declaración por campo.");
        }
        usadas.add(clave);
      }
    }
    return valor;
  }

  const api = Object.freeze({ leerDocumento, leerObservacion: leerDocumento });
  if (typeof window !== "undefined") window.HugiJSON = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();

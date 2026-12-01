/* Metadatos SARIF 2.1.0 del exportador de Shannon · revisión 3760d2f9.
   Solo salen el identificador, una categoría conocida y la fila de procedencia. */
(() => {
  "use strict";

  const categorias = new Map([
    ["shannon/injection", "Inyección"],
    ["shannon/xss", "Secuencias de comandos entre sitios"],
    ["shannon/auth", "Autenticación"],
    ["shannon/authz", "Autorización"],
    ["shannon/ssrf", "Solicitudes desde el servidor"],
    ["shannon/miscellaneous", "Otros controles de seguridad"],
  ]);
  const niveles = new Set(["none", "note", "warning", "error"]);
  const objeto = valor => valor !== null && typeof valor === "object" && !Array.isArray(valor);
  const maximoBytes = 2_000_000;
  const lector = typeof module !== "undefined" && module.exports ? require("./hugi-json.js") : window.HugiJSON;

  function leerShannon(texto) {
    if (typeof texto !== "string" || texto.length > maximoBytes ||
        new TextEncoder().encode(texto).byteLength > maximoBytes) {
      throw new Error("Selecciona un SARIF de Shannon de hasta 2 MB.");
    }
    let informe;
    try {
      informe = lector.leerDocumento(texto.replace(/^\uFEFF/, ""));
    } catch (error) {
      if (error instanceof SyntaxError) throw new Error("El archivo debe contener JSON válido en formato SARIF.");
      throw error;
    }
    if (!objeto(informe) || informe.version !== "2.1.0" || !Array.isArray(informe.runs) ||
        informe.runs.length < 1 || informe.runs.length > 50) {
      throw new Error("Se admite SARIF 2.1.0 con entre una y 50 ejecuciones identificadas.");
    }
    const filas = [];
    for (const [i, ejecucion] of informe.runs.entries()) {
      const driver = ejecucion?.tool?.driver;
      if (driver?.name !== "Shannon") {
        throw new Error("Alguna ejecución pertenece a otro productor o carece del identificador Shannon.");
      }
      if (!Array.isArray(ejecucion.results) || filas.length + ejecucion.results.length > 1000) {
        throw new Error("Falta la lista de resultados o supera las 1000 entradas admitidas.");
      }
      if (ejecucion.invocations !== undefined) {
        if (!Array.isArray(ejecucion.invocations) || ejecucion.invocations.some(x =>
          !objeto(x) || typeof x.executionSuccessful !== "boolean")) {
          throw new Error("Los metadatos de ejecución están incompletos.");
        }
        if (ejecucion.invocations.some(x => !x.executionSuccessful)) {
          throw new Error("Shannon indica que la ejecución quedó incompleta. Revisa el original antes de priorizar.");
        }
      }
      if (driver.rules !== undefined && (!Array.isArray(driver.rules) || driver.rules.length > 1000)) {
        throw new Error("La tabla de reglas de Shannon resulta incompatible con este lector.");
      }
      for (const [j, resultado] of ejecucion.results.entries()) {
        if (!objeto(resultado) || !categorias.has(resultado.ruleId)) {
          throw new Error("Hay un resultado con una categoría que este lector de Shannon no reconoce.");
        }
        if (resultado.ruleIndex !== undefined && (!Number.isInteger(resultado.ruleIndex) ||
            resultado.ruleIndex < 0 || driver.rules?.[resultado.ruleIndex]?.id !== resultado.ruleId)) {
          throw new Error("Una referencia de regla no coincide con la tabla de su ejecución.");
        }
        const id = resultado.properties?.findingId;
        if (typeof id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$/.test(id)) {
          throw new Error("Un identificador falta o queda fuera del perfil de lectura de Hugi (hasta 80 letras ASCII, números, guiones, puntos o dos puntos).");
        }
        if (resultado.level !== undefined && !niveles.has(resultado.level)) {
          throw new Error("Un resultado contiene un nivel SARIF desconocido.");
        }
        if (!objeto(resultado.message) ||
            !["text", "markdown", "id"].some(campo => typeof resultado.message[campo] === "string")) {
          throw new Error("Hay un registro de resultado incompleto en el documento SARIF.");
        }
        // El exportador combina crítica y alta como error. No conserva el grado
        // original por hallazgo. Los mensajes y demás campos libres son privados.
        const fila = {id, titulo: categorias.get(resultado.ruleId), severidad: "Sin declarar",
          ubicacion: "SARIF · ejecución " + (i + 1) + " · resultado " + (j + 1)};
        if (resultado.level !== undefined) fila.nivelSarif = resultado.level;
        filas.push(fila);
      }
    }
    return filas;
  }

  if (typeof module !== "undefined" && module.exports) module.exports = leerShannon;
  if (typeof window !== "undefined") window.leerShannon = leerShannon;
})();

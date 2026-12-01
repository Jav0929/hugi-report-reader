const {test} = require("node:test");
const assert = require("node:assert/strict");
const leerShannon = require("../web/hugi-shannon.js");

function fila(id = "AUTH-01") {
  return {ruleId: "shannon/auth", ruleIndex: 0, level: "error",
    properties: {findingId: id}, message: {text: "Texto privado de la muestra"}};
}

function ejecucion(results = [fila()]) {
  return {tool: {driver: {name: "Shannon", rules: [{id: "shannon/auth"}]}},
    invocations: [{executionSuccessful: true}], results};
}

function entrada(runs = [ejecucion()]) {
  return JSON.stringify({version: "2.1.0", runs});
}

test("rechaza declaraciones duplicadas en el SARIF aun si coinciden las dos", () => {
  for (const ambigua of [
    entrada().replace('"version":', '"version":"2.1.0","version":'),
    entrada().replace('"name":', '"name":"otro","name":'),
    entrada().replace('"level":', String.raw`"le\u0076el":"note","level":`),
  ]) assert.throws(() => leerShannon(ambigua), /campo repetido/);
});

test("devuelve solo el metadato permitido y señala la ejecución y el resultado", () => {
  const dato = fila();
  dato.ruleLevel = "critical";
  dato.properties.severity = "critical";
  dato.properties.prerequisites = "Nota privada";
  dato.message.markdown = "Contenido privado";
  dato.locations = [{physicalLocation: {artifactLocation: {uri: "rutaprivada"}}}];
  assert.deepEqual(leerShannon("\uFEFF" + entrada([ejecucion([dato])])), [{
    id: "AUTH-01", titulo: "Autenticación", severidad: "Sin declarar",
    ubicacion: "SARIF · ejecución 1 · resultado 1", nivelSarif:"error"}]);
});

test("las filas repetidas en distintas ejecuciones permanecen separadas", () => {
  const r = leerShannon(entrada([ejecucion(), ejecucion([fila(), fila("AUTH-02")])]));
  assert.deepEqual(r.map(x => x.id), ["AUTH-01", "AUTH-01", "AUTH-02"]);
  assert.equal(r[2].ubicacion, "SARIF · ejecución 2 · resultado 2");
});

test("admite informe vacío del proveedor y no acepta Otro ni registros mixtos", () => {
  assert.deepEqual(leerShannon(entrada([ejecucion([])])), []);
  const otro = ejecucion([]);
  otro.tool.driver.name = "Otro";
  for (const runs of [[otro], [ejecucion(), otro], []]) assert.throws(() => leerShannon(entrada(runs)));
});

test("rechaza sintaxis, versión, invocación fallida y ausencia de lista", () => {
  const parcial = ejecucion([]);
  parcial.invocations[0].executionSuccessful = false;
  const incompleta = ejecucion();
  delete incompleta.results;
  for (const valor of ["{", "null", "{}", entrada().replace("2.1.0","2.0.0"), entrada([parcial]),
    entrada([incompleta])]) assert.throws(() => leerShannon(valor));
});

test("rechaza ids, índices, categorías y resultados dañados sin revelar datos", () => {
  for (const valor of [null, {...fila(), properties: {findingId: "Privado/largo"}},
    {...fila(), ruleIndex: 3}, {...fila(), ruleId: "Privado/largo"}, {...fila(), message: []},
    {...fila(), level: "Privado/largo"}]) {
    assert.throws(() => leerShannon(entrada([ejecucion([valor])])), err => !err.message.includes("Privado"));
  }
});

test("el nivel SARIF no otorga una gravedad propia al registro", () => {
  const datos = ["note","warning","error","none"].map(level => ({...fila(), level}));
  const sinNivel = fila("hallazgo_local.2026:abc");
  delete sinNivel.level;
  const lista = leerShannon(entrada([ejecucion([...datos,sinNivel])]));
  assert.ok(lista.every(x => x.severidad === "Sin declarar"));
  assert.deepEqual(lista.slice(0,4).map(x => x.nivelSarif), ["note","warning","error","none"]);
  assert.equal(lista[4].id, sinNivel.properties.findingId);
  assert.equal(Object.hasOwn(lista[4], "nivelSarif"), false);
});

test("restringe bytes UTF-8, ejecuciones y total de filas", () => {
  assert.throws(() => leerShannon("á".repeat(1_000_001)));
  assert.throws(() => leerShannon(entrada(Array.from({length:51}, () => ejecucion([])))));
  assert.throws(() => leerShannon(entrada([ejecucion(Array.from({length:600},()=>fila())),
    ejecucion(Array.from({length:401},()=>fila()))])));
  assert.equal(leerShannon(entrada([ejecucion(Array.from({length:1000},()=>fila()))])).length,1000);
});

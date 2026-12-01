"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const { leerObservacion } = require("../web/hugi-json.js");

test("rechaza dos declaraciones de entorno independientemente de su orden", () => {
  for (const tipos of [["produccion", "laboratorio"], ["laboratorio", "produccion"]]) {
    const entrada = `{"entorno":"${tipos[0]}", "entorno":"${tipos[1]}"}`;
    assert.throws(() => leerObservacion(entrada), /campo repetido «entorno»/);
  }
});

test("decodifica los nombres escapados antes de reconocer una clave repetida", () => {
  assert.throws(() => leerObservacion(String.raw`{"entornoId":"sede-1","entorno\u0049d":"sede-2"}`), /campo repetido «entornoId»/);
});

test("admite claves iguales en objetos distintos y comillas en valores", () => {
  const entrada = { fuentes: [{id:"a"}, {id:"b"}], fuente: 'Consta la etiqueta "entorno": en el registro }', entorno: "produccion" };
  assert.deepEqual(leerObservacion(JSON.stringify(entrada)), entrada);
});

test("rechaza un identificador de hallazgo duplicado en un objeto anidado", () => {
  assert.throws(() => leerObservacion('{"hallazgo":{"id":"A","id":"B"}}'), /campo repetido/);
});

test("mantiene el rechazo de sintaxis incompleta antes de recorrer el texto", () => {
  assert.throws(() => leerObservacion('{"entorno":"produccion'), SyntaxError);
});

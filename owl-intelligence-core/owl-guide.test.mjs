import test from "node:test";
import assert from "node:assert/strict";
import {guideAnswer,recommendedMode} from "../src/owl-guide.ts";
test("offline guide handles multilingual greetings and clearly discloses guide scope",()=>{
 assert.match(guideAnswer("oi","pt-BR"),/guia offline/);
 assert.match(guideAnswer("Hello!","en"),/offline site guide/);
 assert.match(guideAnswer("¡Hola!","es"),/guía offline/);
});
test("guide is bounded, unknown questions do not invent an answer",()=>{
 assert.match(guideAnswer("Quanto vale $OWL hoje?","pt-BR"),/Não tenho uma resposta fixa/);
 assert.match(guideAnswer("write a long poem","en"),/don't have a fixed answer/);
 assert.match(guideAnswer("Quais jogos posso jogar?","pt-BR"),/WORLD OWL SURVIVAL.*GRIDBREAKERS está pausado/);
 assert.match(guideAnswer("OWL Image Analysis","en"),/aggregate scene statistics only/);
});
test("local connection decides default, never initiates cloud automatically",()=>{
 assert.equal(recommendedMode(false),"guide");
 assert.equal(recommendedMode(true),"local");
});

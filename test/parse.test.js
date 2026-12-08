// Lancer avec : node test/parse.test.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { parseMenu, slugify } = require('../app/parse.js');

const cats = parseMenu(fs.readFileSync(path.join(__dirname, 'oukla-deliveroo.txt'), 'utf8'));
const by = Object.fromEntries(cats.map(c => [c.nom, c]));
const plat = (cat, nom) => by[cat] && by[cat].plats.find(p => p.nom === nom);

assert.deepStrictEqual(cats.map(c => c.nom), ['Menus', 'Menus tacos', 'Menus sandwiches', 'Menus assiettes', 'Menus paninis', 'Salades', 'Plats cuisinés', 'Assiettes', 'Sandwiches', 'Burgers', 'Paninis', 'Grillades', 'Couscous', 'Desserts', 'Softs']);
assert.ok(!by['Populaires'], 'la section Populaires est ignorée');
assert.strictEqual(by['Menus tacos'].note, 'Avec 1 boisson 33 cL');
assert.deepStrictEqual(plat('Menus tacos', 'Tacos XL'), { nom: 'Tacos XL', prix: 17, desc: '3 Viandes au choix' });
assert.strictEqual(plat('Menus', 'Menu enfant').prix, 9.9);
assert.strictEqual(plat('Plats cuisinés', 'Harira').desc, 'Soupe marocaine');
assert.strictEqual(plat('Burgers', 'Burger maison').desc, 'Steak frais 180 g');
assert.strictEqual(by['Assiettes'].note, 'Avec frites, salade et riz');
assert.strictEqual(plat('Grillades', 'Brochettes de poulet').desc, '2 Pièces');
assert.strictEqual(plat('Couscous', 'Couscous royal').prix, 26.9);
assert.strictEqual(plat('Softs', 'Coca-Cola 33 cL').prix, 2.5);
assert.strictEqual(by['Couscous'].plats.length, 6);
assert.strictEqual(slugify('OUKLA 91 – Vigneux'), 'oukla-91-vigneux');

// Carte tapée à la main, un plat par ligne
const hand = parseMenu('Pizzas\nMargherita 9,50 €\nReine ... 11 €\nDesserts\nTiramisu – 4,90 €');
assert.deepStrictEqual(hand.map(c => [c.nom, c.plats.length]), [['Pizzas', 2], ['Desserts', 1]]);
assert.deepStrictEqual(hand[0].plats[1], { nom: 'Reine', prix: 11 });
assert.strictEqual(require('../app/parse.js').guessName(fs.readFileSync(path.join(__dirname, 'oukla-deliveroo.txt'), 'utf8')), 'OUKLA 91');

const total = cats.reduce((t, c) => t + c.plats.length, 0);
console.log(`OK : ${cats.length} catégories, ${total} plats`);

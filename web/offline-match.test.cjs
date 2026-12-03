const test=require('node:test');const assert=require('node:assert/strict');const match=require('./offline-match.js');
test('requested catalogue facets distinguish nonhuman heroes, pets, regression and Murim',()=>{
 const books=require('./catalog-december.js');const ids=options=>match(books,options).map(b=>b.bookId);
 assert.deepEqual(ids({include:['Исекай','ГГ не человек']}),['evolution-begins-tree','reincarnated-slime']);
 assert.ok(!ids({include:['ГГ не человек']}).includes('monster-pet-evolution'));
 assert.ok(!ids({include:['Исекай']}).includes('medical-return'));
 assert.deepEqual(ids({include:['Мурим']}),['myst-might-mayhem']);
 assert.ok(ids({include:['Система']}).includes('monster-pet-evolution'));
 assert.deepEqual(ids({include:['ГГ не человек'],exclude:['Исекай']}),['skeleton-soldier','i-am-monster']);
});
test('catalogue requires all plus genres and rejects any minus genre',()=>{
 const books=[{id:'a',genres:['Фэнтези','Экшен']},{id:'b',genres:['Фэнтези','Драма']},{id:'c',genres:['Драма']},{id:'d'}];
 const ids=options=>match(books,options).map(b=>b.bookId);
 assert.deepEqual(ids({include:['Фэнтези']}),['a','b']);
 assert.deepEqual(ids({include:['Фэнтези','Экшен']}),['a']);
 assert.deepEqual(ids({include:['Фэнтези'],exclude:['Драма']}),['a']);
 assert.deepEqual(ids({exclude:['Драма']}),['a','d']);
 assert.deepEqual(ids({include:['Драма'],exclude:['Драма']}),[]);
 assert.deepEqual(ids({}),['a','b','c','d']);
});

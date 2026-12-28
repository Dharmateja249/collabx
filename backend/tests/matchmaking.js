const assert=require('node:assert/strict');
const {rank}=require('../services/matchmaking');
const result=rank({requirements:['React','Python','SQL',' python '],covered:['REACT'],interests:['AI'],slots:2,candidates:[{_id:'a',skills:['Python'],interests:['AI'],availability:'available'},{_id:'b',skills:['Python','SQL'],availability:'available'},{_id:'c',skills:['React'],availability:'available'}]});
assert.deepEqual(result.missing,['python','sql']);assert.deepEqual(result.suggested,['b']);assert.deepEqual(result.projectedMissing,[]);
assert.equal(rank({requirements:[],covered:[],interests:[],slots:2,candidates:[{_id:'a',skills:['Python']}]}).suggested.length,0);
assert.equal(rank({requirements:['SQL'],covered:[],interests:[],slots:0,candidates:[{_id:'a',skills:['SQL']}]}).suggested.length,0);
console.log('Matchmaking normalization, marginal coverage, and capacity tests passed');

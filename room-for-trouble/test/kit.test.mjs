import assert from 'node:assert/strict';
import {mutationCaught, suite} from './kit.mjs';
const {test,end}=suite();
test('a killed test is not evidence that a broken rule was caught',()=>{
  assert(!mutationCaught({code:null,signal:'SIGKILL',out:'FAIL it never finished'}));
  assert(!mutationCaught({code:0,out:'all passed'}));
  assert(mutationCaught({code:1,out:'FAIL Pip'}));
});
end();

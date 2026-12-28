import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
test('source modules do not collide under case-insensitive extensionless resolution',()=>{
 const dir=new URL('../src/',import.meta.url);
 const seen=new Map();
 for(const filename of readdirSync(dir)){
  if(!/\.[jt]sx?$/.test(filename))continue;
  const name=filename.replace(/\.[jt]sx?$/,'').toLowerCase();
  assert.ok(!seen.has(name),'Module basename collision: '+seen.get(name)+' and '+filename);
  seen.set(name,filename);
 }
 const entry=readFileSync(new URL('main.tsx',dir),'utf8');
 assert.ok(entry.includes("from './DriveBackupView'"));
 assert.ok(seen.has('drivebackupview')&&seen.has('drivebackup'));
});

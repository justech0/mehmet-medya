import { createInterface } from 'node:readline/promises';
import { emitKeypressEvents } from 'node:readline';
import { getPool } from '../../src/server/db/pool.mjs';
import { hashPassword } from '../../src/server/password.mjs';

function passwordPrompt(label) {
  if (!process.stdin.isTTY) throw new Error('Interactive terminal required');
  return new Promise((resolve, reject) => {
    process.stdout.write(label);
    emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    let value = '';
    function finish(error) {
      process.stdin.off('keypress', onKey);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write('\n');
      if (error) reject(error); else resolve(value);
    }
    function onKey(character, key) {
      if (key?.ctrl && key.name === 'c') return finish(new Error('Cancelled'));
      if (key?.name === 'return') return finish();
      if (key?.name === 'backspace') { value = value.slice(0, -1); return; }
      if (character && !/[\x00-\x1f\x7f]/.test(character) && value.length < 256) value += character;
    }
    process.stdin.on('keypress', onKey);
  });
}

let pool;
try {
  if (!process.stdin.isTTY) throw new Error('Interactive terminal required');
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  const address = (await prompt.question('Admin e-posta: ')).trim().toLowerCase();
  prompt.close();
  if (address.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(address)) throw new Error('Invalid email');
  let password = await passwordPrompt('Şifre (gizli): ');
  const confirmation = await passwordPrompt('Şifre tekrar (gizli): ');
  if (password.length < 14 || password.length > 256 || password !== confirmation) throw new Error('Password requirements not met');
  const hash = await hashPassword(password);
  password = '';
  pool = getPool();
  // Never replace an existing admin or print the hash/password.
  await pool.execute('INSERT INTO admins (email, password_hash) VALUES (?, ?)', [address, hash]);
  console.info('Admin oluşturuldu.');
} catch {
  console.error('Admin oluşturulamadı. Terminal, e-posta, eşleşen en az 14 karakterli şifre ve DB ayarlarını yerelde kontrol edin.');
  process.exitCode = 1;
} finally { await pool?.end(); }

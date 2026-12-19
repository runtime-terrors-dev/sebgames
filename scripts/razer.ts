/**
 * Razer Gold Distribution Hub admin commands.
 *
 *   npm run razer -- seed-session             Store a hub login session (asks for the tokens)
 *   npm run razer -- session                  Show when the stored session expires
 *   npm run razer -- skus                     List Razer MLBB SKUs and prices
 *   npm run razer -- map <ourSku> <razerSku>  Route one storefront SKU to a Razer SKU
 *   npm run razer -- unmap <ourSku>           Stop routing a storefront SKU to Razer
 *   npm run razer -- mappings                 List current SKU mappings
 *   npm run razer -- status <transactionId>   Look up a Razer transaction
 */

import readline from 'node:readline/promises';
import { prisma } from '../lib/prisma';
import { RAZER_MLBB_GAME_ID, tokenExpiry } from '../lib/razer';
import { getRazerClient, prismaRazerSessionStore } from '../lib/razer-routing';

const STATUS_NAMES: Record<number, string> = {
  1: 'Pending',
  2: 'Failed Submission',
  3: 'Success',
  4: 'Failed fulfilment',
  5: 'Submitted',
};

async function seedSession() {
  console.log(
    [
      'Log in to https://distribution.gold.razer.com in a browser window used ONLY for this',
      '(the refresh token changes on every use, so a shared window would log the server out).',
      'Then open DevTools > Application > Local Storage and copy the two values below.',
      'Close the window afterwards without clicking Sign Out.',
      '',
    ].join('\n')
  );

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const token = (await rl.question('authToken: ')).trim().replace(/^"|"$/g, '');
  const refreshToken = (await rl.question('refreshToken: ')).trim().replace(/^"|"$/g, '');
  rl.close();

  const expiresAt = tokenExpiry(token);
  if (!expiresAt || !refreshToken) {
    throw new Error('Those do not look like hub tokens: authToken must be the long eyJ... value.');
  }

  await prismaRazerSessionStore.save({ token, refreshToken, expiresAt });
  // Prove the session works end to end, including a refresh if the token is already old.
  const catalog = await getRazerClient().getCatalog(RAZER_MLBB_GAME_ID);
  console.log(`Session stored. Catalogue check passed: ${catalog.products.length} MLBB SKUs visible.`);
}

async function showSession() {
  const session = await prismaRazerSessionStore.load();
  if (!session) return console.log('No session stored. Run: npm run razer -- seed-session');
  const minutes = Math.round((session.expiresAt.getTime() - Date.now()) / 60000);
  console.log(`Token expires ${session.expiresAt.toISOString()} (${minutes} min). It refreshes itself on use.`);
}

async function listSkus() {
  const catalog = await getRazerClient().getCatalog(RAZER_MLBB_GAME_ID);
  console.log(`${catalog.game.title} (game ${catalog.game.uniqueId})\n`);
  console.table(
    catalog.products.map((p) => ({
      razerSku: p.sku,
      name: p.name,
      retail: p.standardRetailPrice.amount,
      reseller: p.discountedPrice.amount,
      stock: p.stockLevel ?? '',
      active: p.status === 1,
    }))
  );
}

async function mapSku(ourSku?: string, razerSku?: string) {
  if (!ourSku || !razerSku) throw new Error('Usage: map <ourSku> <razerSku>');
  const catalog = await getRazerClient().getCatalog(RAZER_MLBB_GAME_ID);
  const product = catalog.products.find((p) => p.sku === razerSku);
  if (!product) throw new Error(`Razer SKU ${razerSku} is not in the MLBB catalogue. Run "skus" to list them.`);

  const data = { razerSku, razerGameId: RAZER_MLBB_GAME_ID, label: product.name, isActive: true };
  await prisma.razerSkuMap.upsert({ where: { tapTopUpSku: ourSku }, create: { tapTopUpSku: ourSku, ...data }, update: data });
  console.log(`Storefront SKU ${ourSku} -> Razer ${razerSku} (${product.name})`);
}

async function unmapSku(ourSku?: string) {
  if (!ourSku) throw new Error('Usage: unmap <ourSku>');
  const { count } = await prisma.razerSkuMap.deleteMany({ where: { tapTopUpSku: ourSku } });
  console.log(count ? `Removed mapping for ${ourSku}` : `No mapping found for ${ourSku}`);
}

async function listMappings() {
  const rows = await prisma.razerSkuMap.findMany({ orderBy: { tapTopUpSku: 'asc' } });
  if (!rows.length) return console.log('No SKUs are mapped to Razer yet.');
  console.table(rows.map((r) => ({ ourSku: r.tapTopUpSku, razerSku: r.razerSku, label: r.label, active: r.isActive })));
}

async function showStatus(transactionId?: string) {
  if (!transactionId) throw new Error('Usage: status <transactionId>');
  const txn = await getRazerClient().getTransaction(transactionId);
  if (!txn) return console.log(`Transaction ${transactionId} not found in the last 60 days.`);
  console.log({
    transactionId: txn.rgdhTransactionId,
    item: txn.gameItemName,
    status: STATUS_NAMES[txn.transactionStatusId] ?? txn.transactionStatusId,
    payment: txn.paymentStatus,
    amount: `${txn.finalCurrencyCode} ${txn.finalAmount}`,
    commission: txn.commissionAmount,
    remark: txn.remark,
  });
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  switch (command) {
    case 'seed-session':
      return seedSession();
    case 'session':
      return showSession();
    case 'skus':
      return listSkus();
    case 'map':
      return mapSku(args[0], args[1]);
    case 'unmap':
      return unmapSku(args[0]);
    case 'mappings':
      return listMappings();
    case 'status':
      return showStatus(args[0]);
    default:
      console.log('Commands: seed-session | session | skus | map <ourSku> <razerSku> | unmap <ourSku> | mappings | status <transactionId>');
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

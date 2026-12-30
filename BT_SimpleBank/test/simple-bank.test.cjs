const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const solc = require('solc');
const ganache = require('ganache');
const { ethers } = require('ethers');

const source = fs.readFileSync(path.join(__dirname, '../contracts/SimpleBank.sol'), 'utf8');
const input = {
  language: 'Solidity',
  sources: { 'SimpleBank.sol': { content: source } },
  settings: {
    evmVersion: 'shanghai',
    outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } }
  }
};
const output = JSON.parse(solc.compile(JSON.stringify(input)));
const errors = (output.errors || []).filter(e => e.severity === 'error');
assert.equal(errors.length, 0, errors.map(e => e.formattedMessage).join('\n'));
const artifact = output.contracts['SimpleBank.sol'].SimpleBank;

test('Gui, rut va truy van so du cua nhieu tai khoan', async () => {
  const chain = ganache.provider({ logging: { quiet: true }, wallet: { totalAccounts: 3 } });
  try {
    const provider = new ethers.BrowserProvider(chain);
    const alice = await provider.getSigner(0);
    const bob = await provider.getSigner(1);
    const factory = new ethers.ContractFactory(artifact.abi, artifact.evm.bytecode.object, alice);
    const bank = await factory.deploy();
    await bank.waitForDeployment();
    const bobBank = bank.connect(bob);
    const eth = ethers.parseEther;

    assert.equal(await bank.getBankBalance(), 0n);
    await (await bank.deposit({ value: eth('2') })).wait();
    await (await bobBank.deposit({ value: eth('1') })).wait();
    assert.equal(await bank.getMyBalance(), eth('2'));
    assert.equal(await bobBank.getMyBalance(), eth('1'));
    assert.equal(await bank.getBankBalance(), eth('3'));

    await assert.rejects(bank.deposit.staticCall({ value: 0n }));
    await assert.rejects(bobBank.withdraw.staticCall(0n));
    await assert.rejects(bobBank.withdraw.staticCall(eth('2')));
    await (await bank.withdraw(eth('0.5'))).wait();
    assert.equal(await bank.getMyBalance(), eth('1.5'));
    assert.equal(await bobBank.getMyBalance(), eth('1'));
    assert.equal(await bank.getBankBalance(), eth('2.5'));
    await (await bobBank.withdraw(eth('1'))).wait();
    assert.equal(await bobBank.getMyBalance(), 0n);
    assert.equal(await bank.getBankBalance(), eth('1.5'));
  } finally {
    await chain.disconnect();
  }
});

// Kiểm thử bổ sung và đo gas cho hai hợp đồng Profile và Twitter (số liệu dùng trong báo cáo).
// Chạy: node kiem-thu-bo-sung.cjs   (cần đã cài thư viện trong thư mục dự án)
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ROOT = path.join(__dirname, '..', 'ultimate-solidity-course-for-complete-beginners-main');
const load = name => require(require.resolve(name, { paths: [ROOT] }));
const solc = load('solc'), ganache = load('ganache'), { ethers } = load('ethers');

function compile(file, name) {
  const input = {
    language: 'Solidity',
    sources: { [file]: { content: fs.readFileSync(path.join(ROOT, 'Exercises', file), 'utf8') } },
    settings: { outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object'] } } }
  };
  const out = JSON.parse(solc.compile(JSON.stringify(input), {
    import: p => ({ contents: fs.readFileSync(require.resolve(p, { paths: [ROOT] }), 'utf8') })
  }));
  const errors = (out.errors || []).filter(e => e.severity === 'error');
  assert.equal(errors.length, 0, errors.map(e => e.formattedMessage).join('\n'));
  return out.contracts[file][name];
}

const reasonOf = e => e?.info?.error?.data?.reason || e?.reason || e?.shortMessage;
let passed = 0;
const ok = label => { passed++; console.log(`  ĐẠT  ${label}`); };
async function reverts(label, fn, reason) {
  let error;
  try { await fn(); } catch (e) { error = e; }
  assert.ok(error, `Lẽ ra phải bị từ chối: ${label}`);
  if (reason) assert.ok(String(reasonOf(error)).includes(reason), `${label}: nhận được "${reasonOf(error)}"`);
  ok(`${label} -> ${reasonOf(error)}`);
}

(async () => {
  const chain = ganache.provider({ logging: { quiet: true }, wallet: { totalAccounts: 3 } });
  try {
    const provider = new ethers.BrowserProvider(chain, undefined, { cacheTimeout: -1 });
    const [a, b, c] = await Promise.all([0, 1, 2].map(i => provider.getSigner(i)));
    const gas = [];
    const tx = async (label, promise) => {
      const r = await (await promise).wait();
      gas.push([label, r.gasUsed]);
      return r;
    };
    const deploy = async (label, art, ...args) => {
      const k = await new ethers.ContractFactory(art.abi, art.evm.bytecode.object, a).deploy(...args);
      const r = await k.deploymentTransaction().wait();
      gas.push([label, r.gasUsed]);
      console.log(`${label}: ${art.evm.deployedBytecode.object.length / 2} byte mã máy`);
      return k;
    };
    const P = await deploy('Triển khai Profile', compile('28-Twitter-Interaction-Exercise-User.sol', 'Profile'));
    const T = await deploy('Triển khai Twitter', compile('28-Twitter-Interaction-Exercise-Main.sol', 'Twitter'), await P.getAddress());
    const Tb = T.connect(b);

    await reverts('Đăng tweet khi chưa có hồ sơ', () => T.createTweet('Hello'), 'USER NOT REGISTERED');
    await tx('setProfile (tạo mới)', P.setProfile('An', 'Sinh viên'));
    await tx('setProfile (cập nhật)', P.setProfile('An', 'Blockchain'));
    await P.connect(b).setProfile('Bình', 'Bạn học').then(t => t.wait());
    assert.equal((await P.getProfile(a.address)).bio, 'Blockchain'); ok('Hồ sơ được cập nhật');

    await tx('createTweet (19 byte, tweet đầu tiên)', T.createTweet('Xin chao blockchain'));
    await tx('createTweet (19 byte, tweet tiếp theo)', T.createTweet('Xin chao blockchain'));
    await tx('createTweet (280 byte)', T.createTweet('a'.repeat(280)));
    ok('Tweet đúng 280 byte được chấp nhận');
    await reverts('Tweet 281 byte', () => T.createTweet('a'.repeat(281)), 'Tweet is too long bro!');
    const vn = 'ế'.repeat(94);
    console.log(`  "ế" x ${vn.length} = ${ethers.toUtf8Bytes(vn).length} byte`);
    await reverts('Tweet 94 ký tự "ế" (282 byte)', () => T.createTweet(vn), 'Tweet is too long bro!');

    await tx('likeTweet', Tb.likeTweet(a.address, 0));
    await reverts('Thích hai lần', () => Tb.likeTweet(a.address, 0), 'ALREADY LIKED');
    await reverts('Bỏ thích khi chưa thích', () => T.unlikeTweet(a.address, 0), 'YOU HAVE NOT LIKED');
    await reverts('Thích tweet không tồn tại', () => Tb.likeTweet(a.address, 99), 'TWEET DOES NOT EXIST');
    await (await Tb.likeTweet(a.address, 1)).wait();
    assert.equal(await T.getTotalLikes(a.address), 2n); ok('getTotalLikes = 2');
    await tx('unlikeTweet', Tb.unlikeTweet(a.address, 0));
    assert.equal((await T.getTweet(0)).likes, 0n); ok('Bỏ thích đưa lượt thích về 0');

    await tx('replyTweet (7 byte)', Tb.replyTweet(a.address, 0, 'Cam on!'));
    await tx('replyToReply (11 byte)', T.replyToReply(a.address, 0, 0, 'Ban rat tot'));
    const replies = await T.getReplies(a.address, 0);
    assert.deepEqual([replies[1].isNested, replies[1].parentId], [true, 0n]); ok('Phản hồi lồng nhau trỏ đúng phản hồi cha');
    await reverts('Phản hồi rỗng', () => Tb.replyTweet(a.address, 0, ''), 'INVALID REPLY LENGTH');
    await reverts('Trả lời phản hồi không tồn tại', () => T.replyToReply(a.address, 0, 99, 'x'), 'REPLY DOES NOT EXIST');

    await reverts('Người không phải owner đổi giới hạn', () => Tb.changeTweetLength(10), 'Ownable: caller is not the owner');
    await tx('changeTweetLength', T.changeTweetLength(10));
    await reverts('Áp dụng giới hạn mới (11 byte > 10)', () => T.createTweet('a'.repeat(11)), 'Tweet is too long bro!');

    const before = await provider.getBlockNumber();
    await T.getAllTweets(a.address);
    assert.equal(await provider.getBlockNumber(), before); ok('Hàm view không tạo block mới');

    console.log('\nHạn chế đã xác nhận:');
    await (await T.createTweet('')).wait(); console.log('  - Hợp đồng chấp nhận tweet rỗng (0 byte)');
    await (await P.connect(c).setProfile('C', '')).wait();
    await (await P.connect(c).setProfile('', '')).wait();
    await reverts('Đặt tên rỗng làm mất trạng thái đăng ký', () => T.connect(c).createTweet('x'), 'USER NOT REGISTERED');

    console.log('\nGas đã dùng:');
    for (const [label, used] of gas) console.log(`  ${label}: ${used}`);
    console.log(`\nTổng số kiểm tra đạt: ${passed}`);
  } finally { await chain.disconnect(); }
})().catch(e => { console.error(e); process.exitCode = 1; });

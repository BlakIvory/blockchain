const fs = require('fs');
const solc = require('solc');
const ganache = require('ganache');
const { ethers } = require('ethers');
const assert = require('node:assert/strict');

const files = fs.readdirSync('Exercises').filter(f => f.endsWith('.sol'));
const compiled = new Map();
function artifact(prefix, name) {
  const file = files.find(f => f.startsWith(prefix + '-') || f === prefix + '.sol');
  if (!file) throw Error('Không tìm thấy bài ' + prefix);
  if (!compiled.has(file)) {
    const input = {language:'Solidity', sources:{[file]:{content:fs.readFileSync('Exercises/' + file,'utf8')}},
      settings:{outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}};
    const output = JSON.parse(solc.compile(JSON.stringify(input), {import: p => {
      try { return {contents:fs.readFileSync(require.resolve(p),'utf8')}; }
      catch { return {error:'Import not found: ' + p}; }
    }}));
    const errors = (output.errors || []).filter(e => e.severity === 'error');
    if (errors.length) throw Error(errors.map(e => e.formattedMessage).join('\n'));
    compiled.set(file,output.contracts[file]);
  }
  const c = compiled.get(file)[name];
  return {abi:c.abi, bytecode:'0x' + c.evm.bytecode.object};
}
const rpc = ganache.provider({logging:{quiet:true}, wallet:{totalAccounts:3}, chain:{hardfork:'shanghai'}});
const provider = new ethers.BrowserProvider(rpc);
let owner, guest;
async function deploy(prefix, name, ...args) {
  const {abi,bytecode} = artifact(prefix,name);
  const c = await new ethers.ContractFactory(abi,bytecode,owner).deploy(...args);
  await c.waitForDeployment();
  return c;
}
async function tx(label, promise) {
  const receipt = await (await promise).wait();
  console.log('  ✓',label, '| block', receipt.blockNumber);
  return receipt;
}
async function rejected(label, action) {
  try { await action(); } catch (e) {
    if (e.code === 'CALL_EXCEPTION' || e.code === 'UNKNOWN_ERROR') {
      console.log('  ✓',label,'(bị từ chối)'); return;
    }
    throw e;
  }
  throw Error('Lẽ ra phải từ chối: ' + label);
}
function check(label, actual, expected) {
  assert.equal(actual,expected,label);
  console.log('  ✓',label,'=',String(actual));
}
function event(c, receipt, name) {
  const found = receipt.logs.map(l => {try {return c.interface.parseLog(l);} catch {return null;}}).find(l => l && l.name === name);
  assert.ok(found, 'Thiếu event ' + name);
  console.log('  ✓ Event',name);
}
const suites = {
  '4': ['Máy tính', async () => {
    const c = await deploy('4','Calculator');
    await tx('Cộng 10',c.add(10)); await tx('Nhân 3',c.multiply(3)); await tx('Trừ 5',c.subtract(5));
    check('Kết quả',await c.get(),25n);
  }],
  '7-11': ['Twitter cơ bản', async () => {
    const c = await deploy('7-11','Twitter');
    await tx('Đăng tweet',c.createTweet('Xin chào blockchain'));
    check('Tweet',await c.getTweet(await owner.getAddress(),0),'Xin chào blockchain');
  }],
  '13': ['Struct', async () => {
    const c = await deploy('13','Twitter'); await tx('Tạo tweet',c.createTweet('Hello struct'));
    const t = await c.getTweet(await owner.getAddress(),0); check('Nội dung',t.content,'Hello struct');
    check('Lượt thích ban đầu',t.likes,0n);
  }],
  '15': ['Require', async () => {
    const c = await deploy('15','Twitter'); await tx('Tweet hợp lệ',c.createTweet('Hello'));
    await rejected('Tweet quá 280 byte',()=>c.createTweet.staticCall('a'.repeat(281)));
  }],
  '16': ['Modifier', async () => {
    const c = await deploy('16','PausableToken'); const g = await guest.getAddress();
    await rejected('Khách không được pause',()=>c.connect(guest).pause.staticCall());
    await tx('Pause',c.pause()); await rejected('Chuyển khi pause',()=>c.transfer.staticCall(g,10));
    await tx('Unpause',c.unpause()); await tx('Chuyển 10',c.transfer(g,10));
    check('Số dư khách',await c.balances(g),10n);
  }],
  '17': ['Quyền chủ sở hữu', async () => {
    const c = await deploy('17','Twitter'); await tx('Đổi giới hạn thành 5',c.changeTweetLength(5));
    await rejected('Khách đổi giới hạn',()=>c.connect(guest).changeTweetLength.staticCall(10));
    await rejected('Tweet quá dài',()=>c.createTweet.staticCall('123456'));
    await tx('Tweet hợp lệ',c.createTweet('12345'));
  }],
  '18': ['Like và unlike', async () => {
    const c = await deploy('18','Twitter'); const a = await owner.getAddress();
    await tx('Tạo tweet',c.createTweet('Like me')); await tx('Khách thích',c.connect(guest).likeTweet(a,0));
    check('Likes', (await c.getTweet(0)).likes,1n);
    await tx('Bỏ thích',c.connect(guest).unlikeTweet(a,0)); check('Likes', (await c.getTweet(0)).likes,0n);
  }],
  '20': ['Event đăng ký', async () => {
    const c = await deploy('20','EventExample');
    event(c,await tx('Đăng ký',c.registerUser('An',22)),'NewUserRegistered');
    check('Tên', (await c.users(await owner.getAddress())).username,'An');
  }],
  '21': ['Event Twitter', async () => {
    const c = await deploy('21','Twitter'); const a = await owner.getAddress();
    event(c,await tx('Tạo tweet',c.createTweet('Hello event')),'TweetCreated');
    event(c,await tx('Thích',c.connect(guest).likeTweet(a,0)),'TweetLiked');
    event(c,await tx('Bỏ thích',c.connect(guest).unlikeTweet(a,0)),'TweetUnliked');
  }],
  '23': ['Vòng lặp chi phí', async () => {
    const c = await deploy('23','ExpenseTracker'); const a = await owner.getAddress();
    await tx('Thêm chi phí 20',c.addExpense('Sách',20));
    check('Tổng chi phí',await c.getTotalExpenses(a),125n);
  }],
  '24': ['Tổng lượt thích', async () => {
    const c = await deploy('24','Twitter'); const a = await owner.getAddress();
    await tx('Tweet 1',c.createTweet('Một')); await tx('Tweet 2',c.createTweet('Hai'));
    await tx('Thích tweet 1',c.connect(guest).likeTweet(a,0)); await tx('Thích tweet 2',c.connect(guest).likeTweet(a,1));
    check('Tổng likes',await c.getTotalLikes(a),2n);
  }],
  '25': ['Kế thừa', async () => {
    const c = await deploy('25','Game','Demo'); await tx('Tham gia',c.joinGame());
    check('Số người chơi',await c.playerCount(),1n); check('Đã tham gia',await c.players(await owner.getAddress()),true);
  }],
  '26': ['OpenZeppelin Ownable', async () => {
    const c = await deploy('26','Twitter'); await tx('Chủ đổi giới hạn',c.changeTweetLength(100));
    await rejected('Khách đổi giới hạn',()=>c.connect(guest).changeTweetLength.staticCall(200));
    check('Giới hạn',await c.MAX_TWEET_LENGTH(),100n);
  }],
  '27': ['Tương tác hai hợp đồng', async () => {
    const u = await deploy('27-Interaction-Exercise-User','User');
    const g = await deploy('27-Interaction-Exercise-Game','Game',await u.getAddress());
    await tx('Tham gia qua Game',g.startGame('An'));
    check('Tên người chơi',(await u.players(await owner.getAddress())).username,'An');
    check('Số lượt',await g.gameCount(),1n);
  }],
  '28': ['Hồ sơ và Twitter', async () => {
    const p = await deploy('28-Twitter-Interaction-Exercise-User','Profile');
    const c = await deploy('28-Twitter-Interaction-Exercise-Main','Twitter',await p.getAddress());
    await rejected('Chưa có hồ sơ',()=>c.createTweet.staticCall('Hello'));
    await tx('Tạo hồ sơ',p.setProfile('An','Sinh viên')); await tx('Đăng tweet',c.createTweet('Hello profile'));
    check('Nội dung',(await c.getTweet(0)).content,'Hello profile');
    const a=await owner.getAddress(), guestTwitter=c.connect(guest);
    await rejected('Khách chưa đăng ký không được reply',()=>guestTwitter.replyTweet.staticCall(a,0,'Hello'));
    await tx('Khách tạo hồ sơ',p.connect(guest).setProfile('Binh','Ban hoc'));
    await tx('Khách thích tweet',guestTwitter.likeTweet(a,0));
    await rejected('Không được thích hai lần',()=>guestTwitter.likeTweet.staticCall(a,0));
    check('Lượt thích', (await c.getTweet(0)).likes,1n);
    await rejected('Chủ không được bỏ lượt thích của khách',()=>c.unlikeTweet.staticCall(a,0));
    event(c,await tx('Khách trả lời',guestTwitter.replyTweet(a,0,'Cam on!')),'ReplyCreated');
    check('Nội dung reply',(await c.getReplies(a,0))[0].content,'Cam on!');
    event(c,await tx('Chủ trả lời phản hồi của khách',c.replyToReply(a,0,0,'Ban rat tot')),'ReplyToReplyCreated');
    const nested=(await c.getReplies(a,0))[1];
    check('Phản hồi lồng nhau',nested.isNested,true);
    check('ID phản hồi cha',nested.parentId,0n);
    await rejected('Không trả lời phản hồi không tồn tại',()=>c.replyToReply.staticCall(a,0,99,'Hello'));
    await rejected('Không reply tweet không tồn tại',()=>guestTwitter.replyTweet.staticCall(a,99,'Hello'));
    await tx('Khách bỏ thích',guestTwitter.unlikeTweet(a,0));
    check('Lượt thích sau bỏ thích',(await c.getTweet(0)).likes,0n);
  }]
};
async function main() {
  try {
    owner = await provider.getSigner(0); guest = await provider.getSigner(1);
    console.log('Blockchain cục bộ Ganache | Chủ:',await owner.getAddress(),'| Khách:',await guest.getAddress());
    const arg = process.argv[2] || 'all';
    const keys = arg === 'all' ? Object.keys(suites).sort((a,b)=>parseInt(a)-parseInt(b)) : [arg];
    for (const key of keys) {
      if (!suites[key]) throw Error('Bài không hợp lệ. Chọn: ' + Object.keys(suites).join(', '));
      console.log('\nBài',key,'—',suites[key][0]); await suites[key][1]();
    }
    console.log('\n.');
  } finally { await rpc.disconnect(); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});



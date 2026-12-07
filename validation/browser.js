async (page) => {
  let checks = 0;
  const assert = (ok, label) => { if (!ok) throw new Error(label); checks++; };
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (/unique.*key|same key/i.test(message.text())) errors.push(message.text()); });
  await page.addInitScript(() => {
    window.__alerts = [];
    window.alert = value => window.__alerts.push(String(value));
    const originalFetch = window.fetch;
    window.__fetches = [];
    window.fetch = (url, options = {}) => {
      window.__fetches.push({ url: String(url), credentials: options.credentials, method: options.method || 'GET' });
      return originalFetch(url, options);
    };
  });
  await page.route('https://cdn.jsdelivr.net/**', route => route.fulfill({path:'/tmp/bootstrap-fixture/node_modules/bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'}));
  const roomA = 'Bascom Hill Hangout', roomB = 'Fixture & Friends';
  let session = null, nextId = 100;
  let messages = Array.from({length: 5}, (_, i) => ({id: i + 1, poster: i === 0 ? 'Alice' : 'Other', title: `Fixture message ${i + 1}`, content: '<b>Literal fixture content</b>', created: '2026-01-02T03:04:05.000Z', chatroom: roomA}));
  await page.route('https://cs571api.cs.wisc.edu/**', async route => {
    try {
    const request = route.request();
    const raw = request.url(), query = raw.split('?')[1] || '';
    const url = { pathname: raw.split('?')[0], search: query,
      searchParams: { get: key => decodeURIComponent((query.split('&').find(part => part.split('=')[0] === key) || '=').split('=').slice(1).join('=')) } };
    if (url.pathname.endsWith('badgerguard.js')) return route.fulfill({contentType:'application/javascript',body:'window.CS571={getBadgerId:()=>"fixture-only"};'});
    const method = request.method(), path = url.pathname.split('/').pop();
    requests.push({method,path,query:url.search});
    assert(request.headers()['x-cs571-id'] === 'fixture-only', 'API identity header');
    let status = 200, data;
    const body = request.postDataJSON();
    if (path === 'chatrooms' && method === 'GET') data = [roomA, roomB];
    else if (path === 'messages' && method === 'GET') {
      const number = Number(url.searchParams.get('page'));
      assert([1,2,3,4].includes(number), 'valid page request');
      data = {messages: url.searchParams.get('chatroom') === roomA ? (number === 1 ? messages : number === 2 ? [{...messages[1], id: 50, title:'Second page fixture'}] : []) : []};
    } else if ((path === 'login' || path === 'register') && method === 'POST') {
      assert(request.headers()['content-type'] === 'application/json', 'authentication JSON header');
      assert(typeof body.pin === 'string' && /^\d{7}$/.test(body.pin), 'PIN remains seven-digit string');
      if (path === 'register' && body.username === 'taken') {status = 409;data = {};}
      else if (path === 'login' && body.pin === '9999999') {status = 401;data = {};}
      else {session = {id: 1,username:body.username};data = {user:session};}
    } else if (path === 'logout' && method === 'POST') {session = null;data = {};}
    else if (path === 'messages' && method === 'POST') {
      assert(Boolean(session), 'posting requires authenticated fixture session');
      assert(request.headers()['content-type'] === 'application/json', 'message JSON header');
      messages.unshift({...body,id:nextId++,poster:session.username,created:'2026-01-02T03:04:05.000Z',chatroom:url.searchParams.get('chatroom')});data = {};
    } else if (path === 'messages' && method === 'DELETE') {
      const id = Number(url.searchParams.get('id'));
      assert(messages.some(m => m.id === id && m.poster.toLowerCase() === session?.username.toLowerCase()), 'deletion is own post only');
      messages = messages.filter(m => m.id !== id);data = {};
    } else throw new Error(`Unexpected fixture request ${method} ${url}`);
    await route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
    } catch (error) { errors.push('Fixture handler: ' + error.message); console.log('FIXTURE_ERROR',error.message); await route.fulfill({status:500,contentType:'application/json',body:'{}'}); }
  });
  const alertIs = async expected => assert(await page.evaluate(() => window.__alerts.pop()) === expected, `alert: ${expected}`);
  const submit = async name => page.getByRole('button',{name,exact:true}).click();
  const openRoom = async room => {
    await page.getByRole('button',{name:'Chatrooms'}).click();
    await page.getByRole('link',{name:room,exact:true}).click();
    await page.getByRole('heading',{name:`${room} Chatroom`,exact:true}).waitFor();
  };
  await page.goto('__ROOT__');
  await page.getByRole('link',{name:'Login',exact:true}).waitFor().catch(async error => { await page.screenshot({path:'output/playwright/failure.png',fullPage:true}); throw new Error(JSON.stringify({cause:error.message,errors,body:await page.locator('body').innerText()})); });
  assert(await page.getByRole('link',{name:'Logout',exact:true}).count() === 0, 'logged out navigation');
  await openRoom(roomA);
  await page.getByRole('heading',{name:'Fixture message 1',exact:true}).waitFor();
  assert(await page.locator('.card').count() === 5, 'all first page messages');
  assert(await page.getByText('You must be logged in to post!',{exact:true}).count() === 1, 'public readers cannot post');
  assert(await page.getByRole('button',{name:'Delete',exact:true}).count() === 0, 'public readers cannot delete');
  assert(await page.getByText('<b>Literal fixture content</b>',{exact:true}).count() === 5, 'message content remains text');
  for (const [width, columns] of [[400,1],[800,2],[1024,3],[1280,4]]) {
    await page.setViewportSize({width,height:1000});
    const tops = await page.locator('.row > div').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top));
    assert(tops.filter(top => Math.abs(top-tops[0])<1).length === columns, `responsive columns ${width}`);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no horizontal overflow ${width}`);
    if ([400,1280].includes(width)) await page.screenshot({path:`output/playwright/chatroom-${width}.png`,fullPage:true});
  }
  const pageLink = number => page.locator('.pagination .page-link').filter({hasText:new RegExp(`^${number}$`)});
  await pageLink(2).click();
  await page.getByRole('heading',{name:'Second page fixture',exact:true}).waitFor();
  assert((await page.locator('.page-item.active').innerText()).startsWith('2'), 'active second page');
  await pageLink(4).click();
  await page.getByText('There are no messages on  this page yet.',{exact:true}).waitFor();
  await openRoom(roomB);
  await page.getByText('There are no messages on  this page yet.',{exact:true}).waitFor();
  assert((await page.locator('.page-item.active').innerText()).startsWith('1'), 'room change resets pagination');
  await page.getByRole('link',{name:'Register',exact:true}).click();
  await page.getByLabel('Repeat PIN',{exact:true}).waitFor();
  assert(await page.locator('form input').count() === 3, 'registration field count');
  assert(await page.locator('form input[type=password]').count() === 2, 'both registration PINs masked');
  await submit('Register'); await alertIs('You must provide both a username and pin!');
  await page.getByLabel('Username',{exact:true}).fill('alice');
  await page.getByLabel('PIN',{exact:true}).fill('123');
  await page.getByLabel('Repeat PIN',{exact:true}).fill('123');
  await submit('Register'); await alertIs('Your pin must be a 7-digit number!');
  await page.getByLabel('PIN',{exact:true}).fill('0123456');
  await page.getByLabel('Repeat PIN',{exact:true}).fill('1234567');
  await submit('Register'); await alertIs('Your pins do not match!');
  assert(!requests.some(r => r.path === 'register'), 'invalid registration never calls API');
  await page.getByLabel('Username',{exact:true}).fill('taken');
  await page.getByLabel('Repeat PIN',{exact:true}).fill('0123456');
  await submit('Register');
  await page.waitForFunction(() => window.__alerts.length > 0);
  await alertIs('That username has already been taken!');
  await page.getByLabel('Username',{exact:true}).fill('alice');
  await submit('Register');
  await page.getByRole('heading',{name:'Welcome to BadgerChat!',exact:true}).waitFor();
  await alertIs('You have successfully registered!');
  assert(await page.getByRole('link',{name:'Login',exact:true}).count() === 0 && await page.getByRole('link',{name:'Register',exact:true}).count() === 0, 'registration switches navigation immediately');
  await page.reload();
  await page.getByRole('link',{name:'Logout',exact:true}).waitFor();
  assert(await page.evaluate(() => JSON.parse(sessionStorage.getItem('badgerchat-user')).username) === 'alice', 'session persists refresh');
  await openRoom(roomA);
  await page.getByRole('heading',{name:'Fixture message 1',exact:true}).waitFor();
  assert(await page.getByRole('button',{name:'Delete',exact:true}).count() === 1, 'only own case-insensitive username gets delete');
  await submit('Create Post'); await alertIs('You must provide both a title and content!');
  assert(!requests.some(r => r.method === 'POST' && r.path === 'messages'), 'invalid post never calls API');
  await page.getByLabel('Post Title',{exact:true}).fill('Created fixture post');
  await page.getByLabel('Post Content',{exact:true}).fill('This stays inside the explicit mock.');
  await submit('Create Post');
  await page.getByRole('heading',{name:'Created fixture post',exact:true}).waitFor();
  await alertIs('Successfully posted!');
  assert(await page.getByLabel('Post Title',{exact:true}).inputValue() === '' && await page.getByLabel('Post Content',{exact:true}).inputValue() === '', 'post clears both inputs');
  await page.screenshot({path:'output/playwright/authenticated.png',fullPage:true});
  await page.locator('.card').filter({has:page.getByRole('heading',{name:'Created fixture post',exact:true})}).getByRole('button',{name:'Delete',exact:true}).click();
  await page.getByRole('heading',{name:'Created fixture post',exact:true}).waitFor({state:'detached'});
  await alertIs('Successfully deleted the post!');
  await page.getByRole('link',{name:'Logout',exact:true}).click();
  await page.getByText('You have been successfully logged out.',{exact:true}).waitFor();
  assert(await page.evaluate(() => sessionStorage.getItem('badgerchat-user')) === null, 'logout clears storage');
  await page.getByRole('link',{name:'Login',exact:true}).click();
  await page.getByLabel('PIN',{exact:true}).waitFor();
  assert(await page.locator('form input').count() === 2 && await page.locator('form input[type=password]').count() === 1, 'login fields ordered and PIN masked');
  await submit('Login'); await alertIs('You must provide both a username and pin!');
  await page.getByLabel('Username',{exact:true}).fill('alice');
  await page.getByLabel('PIN',{exact:true}).fill('123');
  await submit('Login'); await alertIs('Your pin is not a 7-digit number!');
  assert(!requests.some(r => r.path === 'login'), 'invalid login never calls API');
  await page.getByLabel('PIN',{exact:true}).fill('9999999');
  await submit('Login'); await page.waitForFunction(() => window.__alerts.length > 0);
  await alertIs('Incorrect username or pin!');
  await page.getByLabel('PIN',{exact:true}).fill('0123456');
  await submit('Login');
  await page.getByRole('heading',{name:'Welcome to BadgerChat!',exact:true}).waitFor();
  await alertIs('You have been successfully logged in!');
  await page.getByRole('link',{name:'Logout',exact:true}).waitFor();
  const fetches = await page.evaluate(() => window.__fetches);
  assert(fetches.filter(f => ['POST','DELETE'].includes(f.method)).every(f => f.credentials === 'include'), 'all authenticated mutations include credentials');
  await page.reload();
  await page.getByRole('link',{name:'Logout',exact:true}).waitFor();
  assert(errors.length === 0, `no page errors or React key warnings: ${errors}`);
  return {result:'HW6_BROWSER_CHECKS_PASSED',checks,requests,externalWrites:0,api:'explicit local fixtures only'};
}
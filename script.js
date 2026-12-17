const select = selector => document.querySelector(selector);
const names = {cat: '三花貓', dog: '流浪犬', wildlife: '野生動物'};
const routes = Object.keys(names);
const pick = list => list[Math.floor(Math.random() * list.length)];
const storageKey = 'nccu-animal-dex.endings.v1';
const collected = new Set();
let games;
let currentEnding = null;

function readAlbum() {
  try {
    const ids = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(ids)) ids.forEach(id => collected.add(id));
  } catch {
    select('#notice').textContent = '無法讀取收藏冊，請確認瀏覽器允許儲存資料。';
  }
}

function collect(id) {
  readAlbum();
  const fresh = !collected.has(id);
  collected.add(id);
  try {
    localStorage.setItem(storageKey, JSON.stringify([...collected]));
  } catch {
    select('#notice').textContent = '目前只能暫存收藏冊，關閉或重新整理頁面後可能會失去這次的收藏。';
  }
  return fresh;
}

function goHome() {
  screenFor('home');
}

function screenFor(id) {
  document.body.classList.toggle('landing', id === 'home');
  for (const page of document.querySelectorAll('main > section')) {
    page.hidden = page.id !== id;
  }
  select('#back').hidden = id === 'home';
  select('#' + id + ' h1').focus({preventScroll:true});
  window.scrollTo(0, 0);
}

async function loadAndRun(action) {
  const triggers = document.querySelectorAll('#start, #book, #choices button, #back');
  triggers.forEach(button => button.disabled = true);
  select('#notice').textContent = '';
  try {
    // Refresh titles when opening the album or starting a new story.
    const entries = await Promise.all(routes.map(async key => {
      const response = await fetch('./data/' + key + '.json', {cache: 'no-store'});
      if (!response.ok) throw new Error(key);
      return [key, await response.json()];
    }));
    games = Object.fromEntries(entries);
  } catch {
    select('#notice').textContent = location.protocol === 'file:'
      ? '請透過本機網頁伺服器開啟遊戲。' : '無法載入故事，請再試一次。';
    return;
  } finally {
    triggers.forEach(button => button.disabled = false);
  }
  action();
}

function identityFor(route, id) {
  if (route !== 'wildlife') return {species:route, name:names[route]};
  return {
    species:id.slice(route.length + 1),
    name:games[route].scenes[id].title.replace(/^你是一[隻條]/, '')
  };
}

// Resolve the same species-specific copy for play, album and student ID.
function sceneFor(scene, species) {
  const variant = scene.variants?.[species];
  return variant ? {...scene, ...variant} : scene;
}

function scoreText(scene) {
  return typeof scene.score === 'number' ? `幸福指數 ${scene.score} 分` : '';
}

function buttonFor(label, action, style = '') {
  const button = document.createElement('button');
  button.textContent = label;
  button.className = style;
  button.onclick = action;
  return button;
}

function start() {
  currentEnding = null;
  const route = pick(routes);
  const game = games[route];
  let identity;
  function showScene(id) {
    const scene = sceneFor(game.scenes[id], identity?.species);
    if (scene.randomNext) return showScene(pick(scene.randomNext));
    const enrolled = !identity;
    identity ??= identityFor(route, id);
    const {species} = identity;
    const name = studentNames[id] ?? identity.name;
    select('#play .picture').innerHTML = illustrate(id, species);
    select('#title').textContent = scene.title;
    select('#story').textContent = scene.text ?? '';
    select('#score').textContent = scoreText(scene);
    const choices = select('#choices');
    choices.replaceChildren();
    if (scene.choices) {
      select('#chapter').textContent = (enrolled ? '新生報到' : '校園生活') + ' ・ ' + name;
      for (const choice of scene.choices) {
        const style = scene.choices.length === 1 ? 'primary forward' : 'forward';
        choices.append(buttonFor(choice.label, () => showScene(choice.next), style));
      }
    } else {
      currentEnding = species + '/' + id;
      const fresh = collect(currentEnding);
      select('#chapter').textContent = name + (fresh ? ' ・ 獲得新學生證' : ' ・ 已收藏');
      choices.append(buttonFor('查看學生證收藏冊', () => loadAndRun(showAlbum), 'primary forward'), buttonFor('再玩一次', goHome));
    }
    screenFor('play');
  }
  showScene(game.start);
}

const studentNames = {
  'cat-campus': '老闆娘', 'cat-adopted': '小花', 'dog-adopted': '小胖',
  'cat-star': '奇奇', 'dog-campus-star': '旺旺',
  'cat-star-heavy': '奇奇', 'cat-star-poison': '奇奇',
  'dog-campus-star-heavy': '旺旺', 'dog-campus-star-poison': '旺旺'
};

const profiles = {
  'cat-star-heavy': '每節下課都有人加菜，圓滾滾的校園明星跳不上窗台了。',
  'cat-star-poison': '奇奇遭人投毒身亡，留下空蕩蕩的窗台。',
  'cat-kittens': '和同伴住在山上，一胎接著一胎，總在忙著照顧小貓。',
  'cat-death': '最後一次走下山時，遇上了追趕牠的野狗，沒能逃走。',
  'cat-adopted': '從景美溪走進新家，終於有了一張自己的小床。',
  'dog-adopted': '被救起後有了新家，每天都在門邊等家人回來。',
  'dog-poisoned': '在溪邊翻到一隻雞腿，卻沒能撐過這次食物中毒。',
  'dog-puppies': '在景美溪邊生下小狗，仍得每天出門覓食。',
  'dog-pack': '加入狗群後，因狗群咬傷人而被捕，最後遭到安樂死。',
  'dog-survive': '在校園附近過日子，每天為下一餐和過夜的地方奔走。',
  'dog-queen': '加入狗后放養的狗群，吃飽後常在景美溪畔成群追人。',
  'dog-campus-star-heavy': '同學每天輪流加菜，校園明星胖到爬半個坡就要休息。',
  'dog-campus-star-poison': '校園明星在校門口遭人投毒，幸好有同學陪牠送醫。'
};

function albumTitle(id, scene) {
  return scene.title;
}

function showDetail(id, identity, scene, number) {
  select('#detail .picture').innerHTML = illustrate(id, identity.species);
  select('#studentName').textContent = studentNames[id] ?? identity.name;
  select('#studentSpecies').parentElement.hidden = !studentNames[id];
  select('#studentSpecies').textContent = identity.name;
  select('#studentNumber').textContent = number;
  select('#studentScore').textContent = scoreText(scene);
  select('#detailTitle').textContent = albumTitle(id, scene);
  select('#detail p').textContent = scene.text || profiles[id];
  select('#detail').showModal();
}

function studentCard(id, identity, scene, number) {
  const card = buttonFor('', () => showDetail(id, identity, scene, number), 'card');
  if (currentEnding === identity.species + '/' + id) card.classList.add('current');
  card.innerHTML = illustrate(id, identity.species);
  const tags = document.createElement('span');
  tags.className = 'card-tags';
  if (typeof scene.score === 'number') {
    const score = document.createElement('span');
    score.className = 'score-tag';
    score.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" d="M12 22C9 19 1 14 1 8C1 2 8 0 12 6C16 0 23 2 23 8C23 14 15 20 12 22Z"/></svg>';
    score.append(String(scene.score));
    score.title = scoreText(scene);
    tags.append(score);
  }
  const tag = document.createElement('span');
  tag.className = 'species-tag';
  tag.textContent = studentNames[id] ?? identity.name;
  tags.append(tag);
  card.setAttribute('aria-label', [tag.textContent, scoreText(scene), albumTitle(id, scene)].filter(Boolean).join('，'));
  const label = document.createElement('span');
  label.textContent = albumTitle(id, scene);
  card.prepend(tags);
  card.append(label);
  return card;
}

function showAlbum() {
  readAlbum();
  const pages = select('#pages');
  pages.replaceChildren();
  let found = 0, total = 0;
  const sections = [];
  for (const route of routes) {
    const {scenes, start} = games[route];
    const openings = route === 'wildlife' ? scenes[start].randomNext : [start];
    const heading = document.createElement('h2');
    heading.textContent = names[route];
    const grid = document.createElement('div');
    grid.className = 'grid';
    for (const opening of openings) {
      const identity = identityFor(route, opening);
      for (const [id, scene] of Object.entries(scenes)) {
        if (scene.choices || scene.randomNext) continue;
        total++;
        if (collected.has(identity.species + '/' + id)) {
          found++;
          grid.prepend(studentCard(id, identity, sceneFor(scene, identity.species), 'Z' + String(total).padStart(3, '0')));
        } else {
          const locked = document.createElement('div');
          locked.className = 'locked';
          locked.textContent = '未收錄';
          grid.append(locked);
        }
      }
    }
    sections.push({heading, grid, unlocked: grid.querySelectorAll('.card').length});
  }
  // Keep collected pictures above groups that are still completely locked.
  sections.sort((a,b) => Number(b.unlocked > 0) - Number(a.unlocked > 0));
  for (const {heading, grid} of sections) pages.append(heading, grid);
  select('#count').textContent = `已收藏 ${found} / ${total} 張` + (found ? '' : '，第一張會是哪個故事呢？');
  screenFor('album');
}

select('#cover').innerHTML = illustrate('cover');
select('#start').onclick = () => loadAndRun(start);
select('#book').onclick = () => loadAndRun(showAlbum);
select('#again').onclick = goHome;
select('#back').onclick = goHome;
select('#help').onclick = () => select('#instructions').showModal();

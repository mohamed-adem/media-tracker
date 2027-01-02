import process from 'node:process';

import { pathToFileURL } from 'node:url';

const BASE_URL = process.env.API_URL || process.argv.slice(2).find(arg => !arg.startsWith('--')) || 'https://media-tracker-1hj2.onrender.com';

// 1. Seed Users Definition (one public demo account plus sample profiles)
const SEED_PASSWORD = 'SeedUserPass123!';
const DEMO_PASSWORD = 'DemoUserPass123!';
const DEMO_EMAIL = 'demo@mediatracker.app';

const SEED_USERS = [
  { displayName: 'Media Tracker Demo', email: DEMO_EMAIL, password: DEMO_PASSWORD, bio: 'A sample account for exploring Media Tracker.' },
  { displayName: 'Alex Rivera', email: 'alex.rivera.seed@example.com', bio: 'Cinephile & Sci-Fi enthusiast' },
  { displayName: 'Sarah Chen', email: 'sarah.chen.seed@example.com', bio: 'Avid reader, RPG gamer & TV binge-watcher' },
  { displayName: 'Marcus Vance', email: 'marcus.vance.seed@example.com', bio: 'Indie games, fantasy books & classic cinema' },
  { displayName: 'Elena Rostova', email: 'elena.rostova.seed@example.com', bio: 'Horror movies & mystery novels fan' },
  { displayName: 'David Kim', email: 'david.kim.seed@example.com', bio: 'Competitive gaming, anime & sci-fi books' },
  { displayName: 'Maya Lin', email: 'maya.lin.seed@example.com', bio: 'Documentaries, drama TV & non-fiction' },
  { displayName: 'James Thorne', email: 'james.thorne.seed@example.com', bio: 'Action cinema, thriller novels & AAA games' },
  { displayName: 'Chloe Bennett', email: 'chloe.bennett.seed@example.com', bio: 'Cozy games, romance books & animated movies' },
  { displayName: 'Liam O\'Connor', email: 'liam.oconnor.seed@example.com', bio: 'History books, prestige TV & strategy games' },
  { displayName: 'Sofia Martinez', email: 'sofia.martinez.seed@example.com', bio: 'Foreign films, indie books & platformers' },
  { displayName: 'Ethan Wright', email: 'ethan.wright.seed@example.com', bio: 'Comic books, superhero films & FPS games' },
  { displayName: 'Hannah Abbott', email: 'hannah.abbott.seed@example.com', bio: 'Classics, period dramas & narrative games' },
  { displayName: 'Noah Miller', email: 'noah.miller.seed@example.com', bio: 'Cyberpunk genre lover across all media' },
  { displayName: 'Zoe Dupont', email: 'zoe.dupont.seed@example.com', bio: 'French cinema, graphic novels & puzzle games' },
  { displayName: 'Oliver Jackson', email: 'oliver.jackson.seed@example.com', bio: 'Retro games, sci-fi classics & space opera' },
];

// 2. Media Catalog Items
const MEDIA_CATALOG = [
  // Movies
  {
    kind: 'MOVIE',
    externalId: '27205',
    title: 'Inception',
    year: 2010,
    posterUrl: 'https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg',
    reviews: [
      { rating: 5.0, body: 'Mind-bending visual masterpiece. Christopher Nolan at his absolute peak!' },
      { rating: 4.5, body: 'Incredible score by Hans Zimmer and insane practical effects. Holds up on rewatch.' },
      { rating: 4.0, body: 'Complex plot that keeps you engaged from start to finish.' },
    ]
  },
  {
    kind: 'MOVIE',
    externalId: '157336',
    title: 'Interstellar',
    year: 2014,
    posterUrl: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    reviews: [
      { rating: 5.0, body: 'An emotional roller coaster across time and space. The docking scene gives me chills every time.' },
      { rating: 4.5, body: 'Breathtaking visuals of black holes and relativity. Unforgettable experience.' },
      { rating: 5.0, body: 'One of the best sci-fi movies ever made. Emotional and scientifically ambitious.' }
    ]
  },
  {
    kind: 'MOVIE',
    externalId: '155',
    title: 'The Dark Knight',
    year: 2008,
    posterUrl: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
    reviews: [
      { rating: 5.0, body: 'Heath Ledger\'s Joker performance set the standard for comic book villains forever.' },
      { rating: 4.5, body: 'A thrilling crime drama disguised as a superhero movie. Outstanding pacing.' }
    ]
  },
  {
    kind: 'MOVIE',
    externalId: '693134',
    title: 'Dune: Part Two',
    year: 2024,
    posterUrl: 'https://image.tmdb.org/t/p/w500/6izwz7rsy95ARzTR3poZ8H6c5pp.jpg',
    reviews: [
      { rating: 5.0, body: 'Cinematic spectacle on an epic scale. Denis Villeneuve created a modern sci-fi legend.' },
      { rating: 4.5, body: 'Sound design and cinematography are out of this world. Must watch on a big screen!' }
    ]
  },

  // TV Shows
  {
    kind: 'SHOW',
    externalId: '1396',
    title: 'Breaking Bad',
    year: 2008,
    posterUrl: 'https://image.tmdb.org/t/p/w500/anFx9aTOOYqgS3v7x3R84Kz67ly.jpg',
    reviews: [
      { rating: 5.0, body: 'Flawless television writing. The character arc of Walter White is unparalleled.' },
      { rating: 5.0, body: 'Every single season builds the tension brilliantly. Ozymandias is 10/10 TV.' }
    ]
  },
  {
    kind: 'SHOW',
    externalId: '95396',
    title: 'Severance',
    year: 2022,
    posterUrl: 'https://image.tmdb.org/t/p/w500/pPHpeI2X1qEd1CS1SeyrdhZ4qnT.jpg',
    reviews: [
      { rating: 4.5, body: 'Brilliantly dystopian concept and mystery box writing. Can\'t wait for the next season!' },
      { rating: 5.0, body: 'The finale episode was pure anxiety and excitement. Incredible set design and tone.' }
    ]
  },
  {
    kind: 'SHOW',
    externalId: '94605',
    title: 'Arcane',
    year: 2021,
    posterUrl: 'https://image.tmdb.org/t/p/w500/fqldf2t8ztc9aiwn3k6mlX3tvRT.jpg',
    reviews: [
      { rating: 5.0, body: 'Redefined what animated television can achieve. World-class art style and deep character relationships.' },
      { rating: 4.5, body: 'Even if you don\'t play League of Legends, this show is an absolute masterpiece.' }
    ]
  },

  // Games
  {
    kind: 'GAME',
    externalId: '326243',
    title: 'Elden Ring',
    year: 2022,
    posterUrl: 'https://media.rawg.io/media/games/b29/b294fdd866dcdb643e7bab370a552855.jpg',
    reviews: [
      { rating: 5.0, body: 'Unmatched sense of discovery and exploration. The Lands Between are full of secrets.' },
      { rating: 4.5, body: 'Challenging bosses, incredible build variety, and sublime world design.' }
    ]
  },
  {
    kind: 'GAME',
    externalId: '3328',
    title: 'The Witcher 3: Wild Hunt',
    year: 2015,
    posterUrl: 'https://media.rawg.io/media/games/618/618c2031a07bbff6b4f611f10b6bcdbc.jpg',
    reviews: [
      { rating: 5.0, body: 'Side quests in this game have better stories than most full RPGs. Geralt\'s journey is unforgettable.' },
      { rating: 4.5, body: 'Blood and Wine DLC alone is better than most standalone games.' }
    ]
  },
  {
    kind: 'GAME',
    externalId: '9767',
    title: 'Hollow Knight',
    year: 2017,
    posterUrl: 'https://media.rawg.io/media/games/4cf/4cfc6b7f1850590a4634b08bfab308ab.jpg',
    reviews: [
      { rating: 5.0, body: 'Best metroidvania ever created. Beautiful hand-drawn art and haunting atmosphere.' },
      { rating: 4.5, body: 'Tight controls, intense boss fights, and rewarding exploration of Hallownest.' }
    ]
  },

  // Books
  {
    kind: 'BOOK',
    externalId: 'OL893414W',
    title: 'Dune',
    year: 1965,
    posterUrl: 'https://covers.openlibrary.org/b/id/11481354-L.jpg',
    reviews: [
      { rating: 5.0, body: 'The pinnacle of sci-fi world-building. Politics, ecology, and religion woven seamlessly.' },
      { rating: 4.5, body: 'A dense but extraordinarily rewarding read. Paul Atreides is a fascinating protagonist.' }
    ]
  },
  {
    kind: 'BOOK',
    externalId: 'OL1168083W',
    title: '1984',
    year: 1949,
    posterUrl: 'https://covers.openlibrary.org/b/id/7222246-L.jpg',
    reviews: [
      { rating: 5.0, body: 'Hauntingly prophetic and deeply impactful. George Orwell\'s warning remains timeless.' },
      { rating: 4.0, body: 'A sobering look at surveillance and totalitarian control.' }
    ]
  },
  {
    kind: 'BOOK',
    externalId: 'OL21745884W',
    title: 'Project Hail Mary',
    year: 2021,
    posterUrl: 'https://covers.openlibrary.org/b/id/11200092-L.jpg',
    reviews: [
      { rating: 5.0, body: 'Andy Weir strikes gold again! Rocky and Ryland Grace\'s friendship is heart-warming sci-fi magic.' },
      { rating: 4.5, body: 'Fast-paced, scientifically clever, and incredibly funny.' }
    ]
  }
];

const REVIEW_VOICES = [
  'The ending stayed with me.',
  'I would happily revisit this one.',
  'The pacing worked better for me than I expected.',
  'A few rough edges did not spoil the overall experience.',
  'The atmosphere was the strongest part for me.',
  'I liked the ideas more than every execution choice.',
  'This landed especially well on a second look.',
  'The characters made this worth finishing.',
  'I admired it more than I loved it.',
  'It started slowly, then completely won me over.',
  'The craft is excellent even where the story drags.',
  'This is exactly the kind of story I look for.',
  'I enjoyed the smaller moments most.',
  'Not flawless, but memorable and easy to recommend.',
  'The world-building carried the experience.',
  'It earned its strongest moments without rushing them.'
];

const RATING_PATTERN = [5, 4.5, 4, 3.5, 4.5, 3, 5, 4, 3.5, 4];

function reviewFor(userIndex, itemIndex, media) {
  const source = media.reviews[(userIndex * 2 + itemIndex) % media.reviews.length];
  return {
    rating: RATING_PATTERN[(userIndex * 3 + itemIndex) % RATING_PATTERN.length],
    body: `${source.body} ${REVIEW_VOICES[userIndex % REVIEW_VOICES.length]}`
  };
}

async function apiRequest(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  
  try {
    const res = await fetch(url, { ...options, headers });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    return { ok: false, status: 500, error: err.message };
  }
}

function getUserIdFromToken(token) {
  try {
    const payloadBase64 = token.split('.')[1];
    const payloadJson = Buffer.from(payloadBase64, 'base64').toString('utf8');
    const payload = JSON.parse(payloadJson);
    return payload.sub;
  } catch (e) {
    return null;
  }
}

async function registerOrLoginUser(userDef) {
  // 1. Try Registering
  let res = await apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      displayName: userDef.displayName,
      email: userDef.email,
      password: userDef.password || SEED_PASSWORD
    })
  });

  let token = res.ok ? res.data.accessToken : null;

  // 2. If already exists (400 / 409), try Login
  if (!token) {
    res = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: userDef.email,
        password: userDef.password || SEED_PASSWORD
      })
    });
    if (res.ok) {
      token = res.data.accessToken;
    }
  }

  if (!token) {
    console.error(`❌ Failed to register/login ${userDef.email}:`, res.data || res.error);
    return null;
  }

  // Get userId via JWT token sub or /api/me
  let userId = getUserIdFromToken(token);
  if (!userId) {
    const meRes = await apiRequest('/api/me', {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (meRes.ok && meRes.data.userId) {
      userId = meRes.data.userId;
    }
  }

  return { token, userId };
}

const SAMPLE_LIST = {
  name: 'Far from Earth',
  description: 'Books and films about surviving on other worlds.',
  privateList: true
};
const SAMPLE_ITEMS = [
  ['Interstellar', 'Watch for the way time passes on the water planet.'],
  ['Dune', 'Start here for the politics behind the fight for Arrakis.'],
  ['Dune: Part Two', 'Compare the ending with the last chapters of the book.'],
  ['Project Hail Mary', 'Save this one for a weekend. The science puzzles are half the fun.']
].map(([title, note]) => {
  const { kind, externalId, year, posterUrl } = MEDIA_CATALOG.find(media => media.title === title);
  return { kind, externalId, title, year, posterUrl, note };
});
const SAMPLE_PROGRESS = {
  status: 'COMPLETED', progressCurrent: 1, progressTotal: 1, seasonNumber: null,
  startedAt: '2024-02-01', completedAt: '2024-02-15', privateEntry: false
};
const unfinished = (status, progressCurrent = null, progressTotal = null, seasonNumber = null) => ({
  status, progressCurrent, progressTotal, seasonNumber,
  startedAt: status === 'PLANNED' ? null : '2024-02-01', completedAt: null, privateEntry: false
});
// The demo account shows every stage of a title. Other sample profiles have finished everything.
const DEMO_UNFINISHED = {
  'Severance': unfinished('IN_PROGRESS', 6, 10, 2),
  'Dune': unfinished('IN_PROGRESS', 212, 688),
  'Hollow Knight': unfinished('IN_PROGRESS', 18),
  'Elden Ring': unfinished('PAUSED', 31),
  'Arcane': unfinished('PLANNED'),
  'Project Hail Mary': unfinished('PLANNED')
};

const PROGRESS_UNIT = { BOOK: 'PAGES', GAME: 'HOURS' };

function libraryPayload(userIndex, itemIndex, media) {
  const { kind, externalId, title, year, posterUrl } = media;
  const progress = userIndex === 0 ? DEMO_UNFINISHED[title] : null;
  // The API drops progress details from titles that have not been started.
  const progressUnit = progress?.status === 'PLANNED' ? null : PROGRESS_UNIT[kind] ?? null;
  // Saving a review completes a title, so unfinished samples have none.
  if (progress) return { kind, externalId, title, year, posterUrl, ...progress, progressUnit, rating: null, reviewBody: null };
  const { rating, body } = reviewFor(userIndex, itemIndex, media);
  return { kind, externalId, title, year, posterUrl, ...SAMPLE_PROGRESS, progressUnit, rating, reviewBody: body };
}

function matches(actual, expected) {
  return actual && Object.entries(expected).every(([field, value]) => (actual[field] ?? null) === value);
}

function findMedia(rows, { kind, externalId }) {
  return rows.find(row => row.kind === kind && row.externalId === externalId);
}

function demoApi(token) {
  return async (path, method = 'GET', payload) => {
    const result = await apiRequest(path, {
      method, headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload)
    });
    if (!result.ok) throw new Error(`${method} ${path} failed (${result.status})`);
    return result.data;
  };
}

async function seedDemoList(api, reset = false) {
  const lists = await api('/api/lists');
  let list = lists.find(item => item.name.toLowerCase() === SAMPLE_LIST.name.toLowerCase());
  if (!list) list = await api('/api/lists', 'POST', SAMPLE_LIST);
  const path = `/api/lists/${list.id}`;
  if (reset && !matches(list, SAMPLE_LIST)) await api(path, 'PATCH', SAMPLE_LIST);
  for (const sample of SAMPLE_ITEMS) {
    const item = findMedia(list.items, sample);
    if (!item) await api(`${path}/items`, 'POST', sample);
    else if (reset && item.note !== sample.note) {
      await api(`${path}/items/${item.id}`, 'PATCH', { note: sample.note });
    }
  }
  return list.id;
}

function progressOf(sample) {
  return Object.fromEntries([...Object.keys(SAMPLE_PROGRESS), 'progressUnit'].map(field => [field, sample[field]]));
}

async function restoreLibrary(api) {
  const rows = await api('/api/library');
  if (rows.some(row => ['externalId', 'seasonNumber', 'progressUnit'].some(field => !Object.hasOwn(row, field)))) {
    throw new Error('Deploy the API with library externalId, seasonNumber and progressUnit support before resetting the demo.');
  }
  for (const [index, media] of MEDIA_CATALOG.entries()) {
    const row = findMedia(rows, media);
    const sample = libraryPayload(0, index, media);
    // Adding a title refreshes its cover, and only removing an entry clears its review.
    const replace = row && (row.posterUrl !== sample.posterUrl || (sample.rating === null && row.rating != null));
    if (replace) await api(`/api/library/${row.id}`, 'DELETE');
    if (!row || replace) {
      await api('/api/library', 'POST', sample);
      continue;
    }
    const path = `/api/library/${row.id}`;
    // Replace a visitor's review before restoring public visibility.
    if (!matches(row, { rating: sample.rating, reviewBody: sample.reviewBody })) {
      await api(`${path}/review`, 'PUT', { rating: sample.rating, body: sample.reviewBody });
    }
    const progress = progressOf(sample);
    if (!matches(row, progress)) {
      // The API reads null as "leave unchanged", so clearing a value has to be explicit.
      await api(path, 'PATCH', {
        ...progress,
        clearProgressTotal: progress.progressTotal === null,
        clearSeasonNumber: progress.seasonNumber === null
      });
    }
  }
}

// Only prune visitor additions after fresh reads confirm every sample entry and list item.
async function verifyAndPrune(api, listId) {
  const rows = await api('/api/library');
  for (const [index, media] of MEDIA_CATALOG.entries()) {
    if (!matches(findMedia(rows, media), libraryPayload(0, index, media))) {
      throw new Error(`Demo entry verification failed for ${media.title}`);
    }
  }
  const lists = await api('/api/lists');
  const list = lists.find(row => row.id === listId);
  if (!matches(list, SAMPLE_LIST)) throw new Error('Demo list verification failed');
  const itemIds = SAMPLE_ITEMS.map(sample => {
    const item = findMedia(list.items, sample);
    if (!item || item.note !== sample.note) throw new Error(`Missing sample item: ${sample.title}`);
    return item.id;
  });

  const path = `/api/lists/${list.id}/items`;
  for (const item of list.items) {
    if (!itemIds.includes(item.id)) await api(`${path}/${item.id}`, 'DELETE');
  }
  if (itemIds.some((id, index) => id !== list.items[index].id)) {
    await api(`${path}/order`, 'PUT', { itemIds });
  }
  for (const other of lists) {
    if (other.id !== list.id) await api(`/api/lists/${other.id}`, 'DELETE');
  }
  for (const row of rows) {
    if (!findMedia(MEDIA_CATALOG, row)) await api(`/api/library/${row.id}`, 'DELETE');
  }
}

export async function maintainDemo(mode) {
  if (!['--demo-list-only', '--reset-demo'].includes(mode)) throw new Error('Unknown demo action');
  const login = await apiRequest('/api/auth/login', {
    method: 'POST', body: JSON.stringify({ email: DEMO_EMAIL, password: DEMO_PASSWORD })
  });
  if (!login.ok || !login.data.accessToken) throw new Error('Cannot sign in to the demo');
  const api = demoApi(login.data.accessToken);
  const me = await api('/api/users/me');
  if (me.email !== DEMO_EMAIL) throw new Error('Refusing to modify a non-demo account');
  if (mode === '--demo-list-only') {
    await seedDemoList(api);
    console.log('Demo list ready.');
    return;
  }
  await restoreLibrary(api);
  const listId = await seedDemoList(api, true);
  const { displayName, bio } = SEED_USERS[0];
  if (!matches(me, { displayName, bio })) await api('/api/users/me', 'PATCH', { displayName, bio });
  await verifyAndPrune(api, listId);
  console.log('Restored demo profile, library, reviews and sample list.');
}

async function main() {
  const args = process.argv.slice(2);
  const flags = args.filter(arg => arg.startsWith('-'));
  const urls = args.filter(arg => !arg.startsWith('-'));
  if (flags.length > 1 || urls.length > 1 || (urls.length && !/^https?:\/\//.test(urls[0]))) {
    throw new Error('Usage: node scripts/seed-data.mjs [API_URL] [--demo-list-only|--reset-demo]');
  }
  console.log(`Targeting backend API at: ${BASE_URL}`);
  if (flags.length) return maintainDemo(flags[0]);

  console.log(`--- STEP 1: Creating/Authenticating 15 Seed Users ---`);
  const activeUsers = [];

  for (const uDef of SEED_USERS) {
    const authData = await registerOrLoginUser(uDef);
    if (authData && authData.userId) {
      activeUsers.push({
        ...uDef,
        token: authData.token,
        id: authData.userId
      });
      console.log(`  ✓ Authenticated user: ${uDef.displayName} (${authData.userId})`);
    }
  }

  console.log(`\nSuccessfully ready with ${activeUsers.length} users.\n`);

  if (activeUsers.length < 2) {
    console.error('Not enough users to form friend connections.');
    return;
  }

  console.log(`--- STEP 2: Creating Interconnected Friend Network ---`);
  // Each user sends requests to 5 subsequent users, and the receivers accept!
  let friendCount = 0;
  for (let i = 0; i < activeUsers.length; i++) {
    const sender = activeUsers[i];
    
    // Connect to next 5 users in circular list
    for (let offset = 1; offset <= 5; offset++) {
      const receiverIndex = (i + offset) % activeUsers.length;
      const receiver = activeUsers[receiverIndex];

      // Sender sends request
      const sendRes = await apiRequest(`/api/friends/${receiver.id}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sender.token}` }
      });

      if (sendRes.ok) {
        // Receiver accepts request
        const acceptRes = await apiRequest(`/api/friends/${sender.id}/accept`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${receiver.token}` }
        });

        if (acceptRes.ok) {
          friendCount++;
        }
      }
    }
  }
  console.log(`  ✓ Created and accepted ${friendCount} friend connections.\n`);

  console.log(`--- STEP 3: Populating Media Libraries & Reviews ---`);
  let entryCount = 0;
  let reviewCount = 0;
  let removedCount = 0;

  for (let i = 0; i < activeUsers.length; i++) {
    const user = activeUsers[i];
    // Keep the public demo broad and deterministic; vary sample profiles.
    const userItems = user.email === DEMO_EMAIL
      ? MEDIA_CATALOG
      : Array.from(
          { length: 3 + (i % 6) },
          (_, itemIndex) => MEDIA_CATALOG[(i * 3 + itemIndex * 2) % MEDIA_CATALOG.length]
        );
    const currentLibrary = await apiRequest('/api/library', {
      headers: { Authorization: `Bearer ${user.token}` }
    });
    const desiredKeys = new Set(userItems.map(media => `${media.kind}:${media.title}`));
    for (const entry of currentLibrary.ok ? currentLibrary.data : []) {
      if (!desiredKeys.has(`${entry.kind}:${entry.title}`)) {
        const removed = await apiRequest(`/api/library/${entry.id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${user.token}` }
        });
        if (removed.ok) removedCount++;
      }
    }
    const existingByTitle = new Map(
      (currentLibrary.ok ? currentLibrary.data : [])
        .filter(entry => desiredKeys.has(`${entry.kind}:${entry.title}`))
        .map(entry => [`${entry.kind}:${entry.title}`, entry])
    );

    for (let j = 0; j < userItems.length; j++) {
      const media = userItems[j];
      const payload = libraryPayload(i, j, media);
      const res = await apiRequest('/api/library', {
        method: 'POST',
        headers: { Authorization: `Bearer ${user.token}` },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        entryCount++;
        if (payload.rating !== null) reviewCount++;
      } else if (res.status === 409) {
        const existing = existingByTitle.get(`${media.kind}:${media.title}`);
        if (existing && payload.rating !== null) {
          const updateReview = await apiRequest(`/api/library/${existing.id}/review`, {
            method: 'PUT',
            headers: { Authorization: `Bearer ${user.token}` },
            body: JSON.stringify({ rating: payload.rating, body: payload.reviewBody })
          });
          if (updateReview.ok) reviewCount++;
        }
      }
    }
  }

  const demo = activeUsers.find(user => user.email === DEMO_EMAIL);
  if (!demo) throw new Error('Cannot seed list without the demo account');
  await seedDemoList(demoApi(demo.token));
  console.log(`  ✓ Created ${entryCount} library entries and ${reviewCount} reviews across all users.\n`);
  console.log(`  ✓ Removed ${removedCount} stale sample entries outside each profile's assigned mix.\n`);

  console.log(`====================================================`);
  console.log(`🎉 SEEDING COMPLETE!`);
  console.log(`Summary:`);
  console.log(` - Deployed API: ${BASE_URL}`);
  console.log(` - Users Created: ${activeUsers.length}`);
  console.log(` - Demo login: demo@mediatracker.app / ${DEMO_PASSWORD}`);
  console.log(` - Password for other seed users: ${SEED_PASSWORD}`);
  console.log(` - Sample User Login: ${activeUsers[0].email}`);
  console.log(` - Friendhips Formed: ${friendCount}`);
  console.log(` - Reviews & Library Entries Created: ${entryCount}`);
  console.log(`====================================================`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(err => {
    console.error('Fatal error during seeding:', err);
    process.exitCode = 1;
  });
}

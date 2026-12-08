const fs = require('fs');
const path = require('path');

const DATA_DIR = path.resolve(__dirname, '../ballottsr');
const POLLS_DIR = path.join(DATA_DIR, 'polls');
const INDEX_FILE = path.join(DATA_DIR, 'index.json');

function main() {
  if (!fs.existsSync(POLLS_DIR)) {
    throw new Error(`Polls directory not found: ${POLLS_DIR}`);
  }

  const files = fs.readdirSync(POLLS_DIR)
    .filter(f => f.endsWith('.json'));

  if (files.length === 0) {
    throw new Error('No poll files found. Refusing to overwrite index.');
  }

  const polls = [];
  const ids = new Set();

  for (const filename of files) {
    const filepath = path.join(POLLS_DIR, filename);
    const raw = JSON.parse(fs.readFileSync(filepath, 'utf8'));
const poll = raw.poll || raw;

if (!Number.isFinite(poll.createdAt)) {
  const match = poll.id?.match(/_(\d{13})$/);
  if (match) poll.createdAt = Number(match[1]);
}
    if (
      !poll.id ||
      !poll.title ||
      !Number.isFinite(poll.createdAt) ||
      !poll.status ||
      !poll.method
    ) {
      throw new Error(`Invalid poll metadata: ${filename}`);
    }

    if (ids.has(poll.id)) {
      throw new Error(`Duplicate poll ID: ${poll.id}`);
    }

    ids.add(poll.id);

    polls.push({
      id: poll.id,
      title: poll.title,
      status: poll.status,
      createdAt: poll.createdAt,
      method: poll.method,
      isOfficialElection: !!(poll.isOfficialElection ?? poll.official),
      resultsEmbargoed: !!poll.resultsEmbargoed,
      file: `polls/${filename}`
    });
  }

  polls.sort((a, b) => b.createdAt - a.createdAt);

  const index = {
    subreddit: 'thespinroom',
    polls
  };

  const output = JSON.stringify(index, null, 2) + '\n';
  const tempFile = INDEX_FILE + '.tmp';

  fs.writeFileSync(tempFile, output);
  fs.renameSync(tempFile, INDEX_FILE);

  console.log(`[BallotTSR] Index rebuilt successfully.`);
  console.log(`  Polls indexed: ${polls.length}`);
  console.log(`  Newest: ${polls[0].id}`);
  console.log(`  Oldest: ${polls[polls.length - 1].id}`);
}

try {
  main();
} catch (error) {
  console.error('[BallotTSR] Index generation failed:', error.message);
  process.exit(1);
}

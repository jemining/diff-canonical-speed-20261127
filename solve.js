const CONTEXT = 3;

function tokenize(text) {
  return text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
}

function intern(left, right, start, oldLength, newLength) {
  const dictionary = new Map();
  const oldIds = new Uint32Array(oldLength);
  const newIds = new Uint32Array(newLength);

  for (let i = 0; i < oldLength; i++) {
    const line = left[start + i];
    let id = dictionary.get(line);
    if (id === undefined) {
      id = dictionary.size + 1;
      dictionary.set(line, id);
    }
    oldIds[i] = id;
  }

  let shared = false;
  for (let j = 0; j < newLength; j++) {
    const id = dictionary.get(right[start + j]);
    if (id !== undefined) {
      newIds[j] = id;
      shared = true;
    }
  }
  return shared ? [oldIds, newIds] : null;
}

// One path pointer per diagonal. Only a matching run adds anything to history.
function matchedRuns(oldIds, newIds) {
  const n = oldIds.length;
  const m = newIds.length;
  const offset = m + 1;
  const reach = new Int32Array(n + m + 3);
  const history = new Int32Array(reach.length);
  const runs = [];
  reach[offset] = 1; // Old coordinates are encoded as x + 1. Zero is unreachable.
  const target = n - m;

  for (let d = 1; d <= n + m; d++) {
    const first = Math.max(-d, -m + ((d - m) & 1));
    const last = Math.min(d, n - ((d - n) & 1));
    for (let k = first; k <= last; k += 2) {
      const index = offset + k;
      const fromDelete = reach[index - 1];
      const fromInsert = reach[index + 1];
      const deletion = fromDelete > 0 && fromDelete <= n ? fromDelete + 1 : 0;
      const insertion = fromInsert > 0 && fromInsert - 1 - k <= m ? fromInsert : 0;

      if (deletion === 0 && insertion === 0) {
        reach[index] = 0;
        continue;
      }

      const useDeletion = deletion >= insertion;
      let x = (useDeletion ? deletion : insertion) - 1;
      let y = x - k;
      const start = x;
      let path = history[useDeletion ? index - 1 : index + 1];

      while (x < n && y < m && oldIds[x] === newIds[y]) {
        x++;
        y++;
      }

      if (x > start) {
        const previous = path;
        path = runs.length + 1;
        runs.push(start, y - (x - start), x - start, previous);
      }
      if (k === target && x === n) {
        const result = [];
        while (path !== 0) {
          result.push(path - 1);
          path = runs[path + 2];
        }
        return { runs, reversePath: result };
      }

      reach[index] = x + 1;
      history[index] = path;
    }
  }
  throw new Error('No edit path reaches both endpoints');
}

function changedRuns(left, right, prefix, endOld, endNew) {
  const changes = [];
  let oldAt = prefix;
  let newAt = prefix;
  if (oldAt < endOld && newAt < endNew) {
    const ids = intern(left, right, prefix, endOld - prefix, endNew - prefix);
    if (ids !== null) {
      const { runs, reversePath } = matchedRuns(...ids);
      for (let i = reversePath.length - 1; i >= 0; i--) {
        const at = reversePath[i];
        const x = prefix + runs[at];
        const y = prefix + runs[at + 1];
        const length = runs[at + 2];
        if (x > oldAt || y > newAt) changes.push({ oldAt, newAt, oldEnd: x, newEnd: y });
        oldAt = x + length;
        newAt = y + length;
      }
    }
  }
  if (oldAt < endOld || newAt < endNew) {
    changes.push({ oldAt, newAt, oldEnd: endOld, newEnd: endNew });
  }
  return changes;
}

function emit(out, prefix, lines, start, end) {
  for (let at = start; at < end; at++) {
    const line = lines[at];
    out.push(prefix + line);
    if (line.charCodeAt(line.length - 1) !== 10) out.push('\n%\n');
  }
}

function patch(left, right, changes) {
  const out = [''];
  let hunks = 0;
  let deleted = 0;
  let inserted = 0;
  let first = 0;
  while (first < changes.length) {
    let last = first;
    while (last + 1 < changes.length && changes[last + 1].oldAt - changes[last].oldEnd <= 2 * CONTEXT) {
      last++;
    }

    const head = changes[first];
    const tail = changes[last];
    const before = Math.min(CONTEXT, head.oldAt);
    const after = Math.min(CONTEXT, left.length - tail.oldEnd);
    const oldStart = head.oldAt - before;
    const newStart = head.newAt - before;
    const oldEnd = tail.oldEnd + after;
    const newEnd = tail.newEnd + after;
    out.push(`@ ${oldStart + 1} ${oldEnd - oldStart} ${newStart + 1} ${newEnd - newStart}\n`);

    let cursor = oldStart;
    for (let i = first; i <= last; i++) {
      const change = changes[i];
      emit(out, '=', left, cursor, change.oldAt);
      emit(out, '-', left, change.oldAt, change.oldEnd);
      emit(out, '+', right, change.newAt, change.newEnd);
      cursor = change.oldEnd;
      deleted += change.oldEnd - change.oldAt;
      inserted += change.newEnd - change.newAt;
    }
    emit(out, '=', left, cursor, oldEnd);
    hunks++;
    first = last + 1;
  }

  out[0] = `makefun-diff/1 old=${left.length} new=${right.length} hunks=${hunks} deleted=${deleted} inserted=${inserted}\n`;
  return out.join('');
}

export function run(input) {
  if (input === null || typeof input !== 'object' || typeof input.old !== 'string' || typeof input.new !== 'string') {
    throw new TypeError('Expected { old, new } strings');
  }
  const left = tokenize(input.old);
  if (input.old === input.new) return patch(left, left, []);
  const right = tokenize(input.new);
  const overlap = Math.min(left.length, right.length);

  let prefix = 0;
  while (prefix < overlap && left[prefix] === right[prefix]) prefix++;
  let suffix = 0;
  while (suffix < overlap - prefix && left[left.length - suffix - 1] === right[right.length - suffix - 1]) {
    suffix++;
  }
  return patch(left, right, changedRuns(left, right, prefix, left.length - suffix, right.length - suffix));
}

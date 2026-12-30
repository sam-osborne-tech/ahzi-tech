/* The nightly load, as a working demonstration by Ahzi. Every student in it is made up.

   Part 1 is the loader. It reads bytes in the layout of Attachment A, checks them, compares them with the last
   good night and keeps a dated history. It knows nothing about the page.
   Part 2 is the page. */

/* ==================== Part 1: the loader ==================== */

const INT64 = "INT64", STRING = "STRING", DATE = "DATE";

// The four files as revised December 18, 2026. In the file, each name carries its table name: STUDENTS.ID.
export const LAYOUT = {
  Students: {
    ID: INT64, STUDENT_NUMBER: INT64, STATE_STUDENTNUMBER: STRING, "STUDENTCOREFIELDS.PREVSTUDENTID": STRING,
    FIRST_NAME: STRING, MIDDLE_NAME: STRING, LAST_NAME: STRING, GRADE_LEVEL: INT64, SCHOOLID: INT64,
    ENROLL_STATUS: INT64, ENTRYDATE: DATE, ENTRYCODE: STRING, EXITDATE: DATE, EXITCODE: STRING,
    WITHDRAWAL_REASON_CODE: STRING, DISTRICTENTRYDATE: DATE, SCHOOLENTRYDATE: DATE, CLASSOF: INT64,
    TRANSACTION_DATE: DATE,
  },
  ReEnrollments: {
    ID: INT64, STUDENTID: INT64, SCHOOLID: INT64, GRADE_LEVEL: INT64, ENTRYDATE: DATE, ENTRYCODE: STRING,
    EXITDATE: DATE, EXITCODE: STRING, WITHDRAWAL_REASON_CODE: STRING, TYPE: INT64,
  },
  Schools: {
    DCID: INT64, SCHOOL_NUMBER: INT64, NAME: STRING, ABBREVIATION: STRING, ALTERNATE_SCHOOL_NUMBER: INT64,
    LOW_GRADE: INT64, HIGH_GRADE: INT64, TRANSACTION_DATE: DATE,
  },
  Terms: {
    DCID: INT64, ID: INT64, SCHOOLID: INT64, YEARID: INT64, NAME: STRING, ABBREVIATION: STRING, FIRSTDAY: DATE,
    LASTDAY: DATE, ISYEARREC: INT64, PORTION: INT64, TRANSACTION_DATE: DATE,
  },
};
export const KEY = { Students: "id", ReEnrollments: "id", Schools: "dcid", Terms: "dcid" };
export const TABLE = {
  Students: "dim_student_history", ReEnrollments: "fact_enrollment_history",
  Schools: "dim_school_history", Terms: "dim_term_history",
};
const NIGHTLY = ["Students", "ReEnrollments"];

// Settings. In production they sit in the Institute's own repository.
export const LIMIT = { fewerRows: 0.05, badRows: 0.01, withoutStudent: 0.02 };
export const SET_TIME = "6:00\u00a0AM";
export const HERON_SCHOOLS = [12, 30];
const NOBODY_IS_GONE = "On a night with bad rows nobody is marked as gone, so they stay. The next clean night decides.";
const MAY_BE_EMPTY = ["withdrawal_reason_code"];   // blank in CIE's own test export
const OPEN_END = "9999-12-31";

const CARRIAGE_RETURN = 13, LINE_FEED = 10;
const windows1252 = new TextDecoder("windows-1252");
const NOT_A_LETTER = /[\x00-\x1f\x7f\x81\x8d\x8f\x90\x9d]/;   // control bytes, and five that Windows-1252 leaves empty

export const columnsOf = file => Object.entries(LAYOUT[file]).map(([name, type]) => ({
  type,
  header: name.includes(".") ? name : `${file.toUpperCase()}.${name}`,
  field: name.split(".").pop().toLowerCase(),
}));

const count = n => n.toLocaleString("en-US");
const plural = (n, one, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`;
const list = words => words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
export const runId = night => `run_${night.replaceAll("-", "")}_0200`;

export function dayBefore(day) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function isRealDay(text) {
  const [, year, month, day] = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text) ?? [];
  if (!day) return false;
  const d = new Date(Date.UTC(+year, month - 1, +day));
  return d.getUTCMonth() === month - 1 && d.getUTCDate() === +day;
}

/* ---------- reading ---------- */

/** Cuts the bytes at every bare carriage return. What stands after the last one is a row that was cut off. */
function splitRows(bytes) {
  const lines = [];
  let start = 0;
  for (let end = bytes.indexOf(CARRIAGE_RETURN); end !== -1; end = bytes.indexOf(CARRIAGE_RETURN, start)) {
    lines.push(bytes.subarray(start, end));
    start = end + 1;
  }
  return { lines, rest: bytes.subarray(start) };
}

/** One row of text becomes values, or the reason why it cannot. A quote mark is plain text. A blank is null. */
function readRow(text, columns) {
  const cells = text.split("\t");
  if (cells.length !== columns.length) return { why: `${cells.length} columns, not ${columns.length}` };
  const row = {};
  for (const [i, { field, type, header }] of columns.entries()) {
    const cell = cells[i];
    if (NOT_A_LETTER.test(cell)) return { why: `${header} holds a byte that is no letter` };
    if (cell === "") row[field] = null;
    else if (type === INT64 && !/^-?\d+$/.test(cell)) return { why: `${header} is not a number` };
    else if (type === DATE && !isRealDay(cell)) return { why: `${header} is not a real day` };
    else row[field] = type === INT64 ? Number(cell) : cell;
  }
  return { row };
}

/** Bytes in, rows out. A row that breaks a rule is set aside with its line number. The header is line 1. */
export function read(file, bytes) {
  const columns = columnsOf(file), { lines, rest } = splitRows(bytes);
  const header = windows1252.decode(lines[0] ?? rest).split("\t");
  const rows = new Map(), bad = [], filled = new Set();
  lines.slice(1).forEach((line, i) => {
    const { row, why } = readRow(windows1252.decode(line), columns);
    const id = row?.[KEY[file]];
    if (why || id === null || rows.has(id)) {
      bad.push({ line: i + 2, why: why ?? (id === null ? "the key is blank" : "the key is there twice") });
      return;
    }
    rows.set(id, row);
    for (const { field } of columns) if (row[field] !== null) filled.add(field);
  });
  return { header, rows, bad, filled, lines, total: Math.max(lines.length - 1, 0), cut: rest.length > 0 };
}

/* ---------- checking ---------- */

/** Says in one sentence how a header differs from Attachment A. Upper and lower case are the same. */
export function layoutProblem(file, header) {
  const want = columnsOf(file).map(c => c.header), have = header.map(h => h.toUpperCase().slice(0, 60)), name = `${file}.txt`;
  const missing = want.filter(h => !have.includes(h)), unknown = have.filter(h => !want.includes(h));
  if (have.length === want.length && missing.length === 1 && have.indexOf(unknown[0]) === want.indexOf(missing[0]))
    return `Column ${want.indexOf(missing[0]) + 1} of ${name} is now called ${unknown[0]}. The agreed name is ${missing[0]}.`;
  if (have.length < want.length && missing.length)
    return `${name} has ${plural(have.length, "column")}, not ${want.length}. ${missing.length > 3
      ? `${missing.length} are` : `${list(missing)} ${missing.length > 1 ? "are" : "is"}`} missing.`;
  if (have.length > want.length) return `${name} has ${have.length} columns, not ${want.length}.`;
  const at = have.findIndex((h, i) => h !== want[i]);
  return at < 0 ? null : `Column ${at + 1} of ${name} is ${have[at]}. It should be ${want[at]}.`;
}

export const CHECKS = ["Arrived", "Not Empty", "Layout", "Last Row", "Row Count", "Good Rows", "Filled Columns", "Both Schools", "Matching Students"];

/** Nine checks. The first three decide whether the rest can run at all. `last` is what was accepted before. */
export function judge(files, last = {}) {
  const names = Object.keys(files), data = {}, checks = [];
  const check = (name, problems, passed) => {
    problems = problems.filter(Boolean);
    checks.push({ name, state: problems.length ? "failed" : "passed", says: problems.length ? problems : [passed()] });
    return !problems.length;
  };
  const each = test => names.map(file => test(file, data[file], last[file]));
  const what = { Students: "students", ReEnrollments: "past enrollments", Schools: "schools", Terms: "terms" };

  const canRead =
    check("Arrived", names.map(f => !files[f] && `${f}.txt had not come by ${SET_TIME}.`),
      () => ({ 1: "The file is here.", 2: "Both files are here." })[names.length] ?? "All four files are here.")
    && check("Not Empty", names.map(f => !files[f].length && `${f}.txt has 0 bytes.`),
      () => `${list(names.map(f => count(files[f].length)))} bytes.`)
    && check("Layout", names.map(f => {
      if (files[f].includes(LINE_FEED)) return `Rows in ${f}.txt end with a line feed. They should end with a bare carriage return.`;
      data[f] = read(f, files[f]);
      return layoutProblem(f, data[f].header);
    }), () => `${list(names.map(f => columnsOf(f).length))} columns, as in Attachment A.`);

  if (canRead) {
    check("Last Row", each((f, d) => d.cut && `${f}.txt stops in the middle of line ${count(d.lines.length + 1)}.`),
      () => names.length > 1 ? "Each file ends with a whole row." : "The file ends with a whole row.");
    check("Row Count", each((f, d, was) => (!d.total && `${f}.txt has no rows.`)
      || (was && d.total < was.total * (1 - LIMIT.fewerRows)
        && `${f}.txt has ${count(d.total)} rows. Last time it had ${count(was.total)}. The limit is ${LIMIT.fewerRows * 100} percent fewer.`)),
      () => `${list(each((f, d, was) => `${count(d.total)} ${what[f]}${was ? ` (${count(was.total)} last time)` : ""}`))}.`);
    check("Good Rows", each((f, d) => d.bad.length > d.total * LIMIT.badRows
      && `${count(d.bad.length)} of ${count(d.total)} rows in ${f}.txt are bad. The limit is ${LIMIT.badRows * 100} percent.`),
      () => {
        const bad = names.filter(f => data[f].bad.length);
        return bad.length ? `${list(bad.map(f => `${data[f].bad.length} of ${count(data[f].total)} rows in ${f}.txt`))} are bad and set aside. Up to ${LIMIT.badRows * 100} percent may be.`
          : "Every row has all its columns, real numbers and real days.";
      });
    check("Filled Columns", each((f, d, was) => {
      const lost = was ? [...was.filled].filter(c => !d.filled.has(c) && !MAY_BE_EMPTY.includes(c)) : [];
      return lost.length && `${list(lost.map(c => c.toUpperCase()))} in ${f}.txt had values last time and is empty now.`;
    }), () => Object.keys(last).length ? "No column lost its values since last time." : "There is no earlier file to compare with.");
    if (data.Students) {
      const at = HERON_SCHOOLS.map(s => [...data.Students.rows.values()].filter(r => r.schoolid === s).length);
      check("Both Schools", HERON_SCHOOLS.map((s, i) => !at[i] && `Students.txt has no students at school ${s}.`),
        () => `${list(HERON_SCHOOLS.map((s, i) => `${count(at[i])} at school ${s}`))}.`);
    }
    if (data.Students && data.ReEnrollments) {
      const { rows } = data.ReEnrollments, lone = [...rows.values()].filter(r => !data.Students.rows.has(r.studentid)).length;
      check("Matching Students", [lone > rows.size * LIMIT.withoutStudent
        && `${count(lone)} of ${count(rows.size)} past enrollments belong to nobody in Students.txt.`],
        () => lone ? `${count(rows.size - lone)} of ${count(rows.size)} past enrollments belong to a student in the same night’s file.`
          : `All ${count(rows.size)} past enrollments belong to a student in the same night’s file.`);
    }
  }
  const failures = checks.filter(c => c.state === "failed").flatMap(c => c.says);
  return { checks, data, failures };
}

/* ---------- comparing, and the dated history ---------- */

// A new TRANSACTION_DATE alone makes no new version.
const changedFields = (was, now) => Object.keys(now).filter(f => f !== "transaction_date" && was[f] !== now[f]);

/** Plays one file of one night into the history of its table. Nothing is overwritten and nothing is deleted. */
function merge(history, file, { night, rows, mayClose, lastRows }) {
  const next = new Map(history), run = runId(night), changes = [];
  const tally = { added: 0, changed: 0, same: 0, gone: 0, waiting: 0, touched: 0, opened: 0, closed: 0 };
  const open = (row, inFile = true) => (tally.opened++, { from: night, to: OPEN_END, current: true, inFile, run, row });
  const close = version => (tally.closed++, { ...version, to: dayBefore(night), current: false });

  for (const [id, row] of rows) {
    const versions = history.get(id), now = versions?.at(-1);
    if (!now) {
      next.set(id, [open(row)]);
      tally.added++;
      changes.push({ id, kind: "new", row });
      continue;
    }
    const fields = changedFields(now.row, row);
    if (now.current && now.inFile && !fields.length) {
      tally.same++;
      const before = lastRows?.get(id);
      if (before && before.transaction_date !== row.transaction_date) tally.touched++;
      continue;
    }
    next.set(id, [...versions.slice(0, -1), now.current ? close(now) : now, open(row)]);
    tally.changed++;
    changes.push({ id, kind: now.current && now.inFile ? "changed" : "back", fields, row });
  }
  for (const [id, versions] of history) {
    const now = versions.at(-1);
    if (rows.has(id) || !now.current || !now.inFile) continue;
    if (!mayClose(now.row)) { tally.waiting++; continue; }
    // A student who left keeps one open version with the last known values. We never guess a status.
    next.set(id, [...versions.slice(0, -1), close(now), ...(file === "Students" ? [open(now.row, false)] : [])]);
    tally.gone++;
    changes.push({ id, kind: "gone", row: now.row });
  }
  return { history: next, ...tally, changes };
}

/** What each load has to prove: at most one open version per key, and no two versions on the same day. */
function prove(history) {
  let rows = 0, twice = 0, overlaps = 0;
  for (const versions of history.values()) {
    rows += versions.length;
    if (versions.filter(v => v.current).length > 1) twice++;
    versions.forEach((v, i) => { if (v.to < v.from || (i && versions[i - 1].to >= v.from)) overlaps++; });
  }
  return { rows, keys: history.size, twice, overlaps };
}

const EMPTY = Object.fromEntries(Object.keys(LAYOUT).map(file => [file, new Map()]));

/** One fingerprint of every row in the four tables. Change one letter and it is a different one. */
export async function fingerprint(tables) {
  const lines = [];
  for (const file of Object.keys(LAYOUT)) for (const id of [...tables[file].keys()].sort((a, b) => a - b))
    for (const v of tables[file].get(id)) lines.push([TABLE[file], v.from, v.to, v.current, v.inFile, v.run, ...Object.values(v.row)].join("\t"));
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(lines.join("\n")));
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
}

export function createWarehouse() {
  const archive = new Map();   // night: the bytes that were accepted, as they came
  const read = new Map();      // night: the same, read
  const after = new Map();     // night: the tables when that night was in
  const log = [];

  const nights = () => [...archive.keys()].sort();
  const nightBefore = night => nights().filter(n => n < night).at(-1);
  const tables = () => after.get(nights().at(-1)) ?? EMPTY;

  /** The newest accepted file of each kind up to a night. */
  function lastFiles(night) {
    const last = {};
    for (const n of nights()) if (n <= night) Object.assign(last, read.get(n));
    return last;
  }

  /** Starts from the evening before and plays one night. All four tables move together, or none does. */
  function play(night) {
    const before = after.get(nightBefore(night)) ?? EMPTY, data = read.get(night), last = lastFiles(dayBefore(night));
    const clean = !Object.values(data).some(d => d.bad.length);
    const next = { ...before }, result = {};
    for (const file of Object.keys(data)) {
      // On a night with bad rows nobody is marked as gone. When a student leaves, the past enrollments stay open.
      const mayClose = file === "ReEnrollments" ? row => clean && data.Students.rows.has(row.studentid) : () => clean;
      const { history, ...tally } = merge(before[file], file, { night, rows: data[file].rows, mayClose, lastRows: last[file]?.rows });
      const proof = prove(history);
      if (proof.twice || proof.overlaps) throw new Error(`The history of ${file} does not hold together.`);
      next[file] = history;
      result[file] = { ...tally, ...proof, total: data[file].total, bad: data[file].bad };
    }
    after.set(night, next);
    return result;
  }

  return {
    log, nights, tables, archive,
    tablesAfter: night => after.get(night) ?? EMPTY,
    lastFiles,

    /** All rows in the archive. A file that went in with two nights counts once. */
    rowsReceived() {
      const rows = new Map();
      for (const [night, files] of archive) for (const file in files) rows.set(files[file], read.get(night)[file].total);
      return [...rows.values()].reduce((sum, n) => sum + n, 0);
    },

    /** Checks the files of a night. Good files go in, and every later night is played again on top of them. */
    load(night, files, reason = "nightly") {
      const last = lastFiles(night), { checks, data, failures } = judge(files, last);
      const entry = { run: runId(night), night, reason, held: failures.length > 0, why: failures[0] };
      log.push(entry);
      if (failures.length) return { night, held: true, files, checks, data, failures, last };
      archive.set(night, files);
      read.set(night, data);
      const result = play(night), later = nights().filter(n => n > night);
      later.forEach(play);
      entry.result = result;
      return { night, held: false, files, checks, data, failures, last, result, later };
    },

    /** What a file would change in the tables as they are now. Nothing is written. */
    preview(file, { rows, bad }) {
      // The past enrollments of a student who left stay open, so nobody misses them in the file.
      const left = row => file === "ReEnrollments" && !tables().Students.get(row.studentid)?.at(-1).inFile;
      const history = new Map([...tables()[file]].filter(([id, versions]) => rows.has(id) || !left(versions.at(-1).row)));
      return merge(history, file, { night: OPEN_END, rows, mayClose: () => !bad.length });
    },

    /** Runs a night again from the archive, and compares every row of the history before and after. */
    async again(night) {
      const was = tables(), outcome = this.load(night, archive.get(night), "again"), is = tables();
      const rows = all => Object.values(all).reduce((sum, history) => sum + prove(history).rows, 0);
      const before = await fingerprint(was), now = await fingerprint(is);
      return { ...outcome, before, now, rowsBefore: rows(was), rowsNow: rows(is), same: before === now };
    },
  };
}

/** Which version of a student was open on a day. Days before the first load come from the dates CIE sent. */
export function asOf(tables, id, day, firstNight) {
  const versions = tables.Students.get(id);
  if (!versions) return null;
  if (day >= versions[0].from) return { by: "version", version: versions.find(v => v.from <= day && day <= v.to) };
  const past = [...tables.ReEnrollments.values()].map(v => v.at(-1)).filter(v => v.current && v.row.studentid === id).map(v => v.row);
  const covering = [...past, versions[0].row].filter(r => r.entrydate <= day && (r.exitdate === null || day <= r.exitdate));
  return { by: "dates", enrollment: covering.sort((a, b) => a.entrydate < b.entrydate ? 1 : -1)[0] ?? null, since: firstNight };
}

/* ==================== Part 2: the page ==================== */

function page() {
  const NIGHTS = ["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07"], FRIDAY = "2027-01-08", WEEK = [...NIGHTS, FRIDAY];
  const STEPS = [
    ["Received", "Each file is copied to the archive exactly as it came."],
    ["Checked", "Nine checks decide whether the files are complete and in the agreed layout."],
    ["Converted", "Windows-1252 text becomes UTF-8. Every number and every day is tested."],
    ["Compared", "Each record is compared with the last good night."],
    ["Loaded", "The whole night goes in, or none of it does."],
  ];
  const STATUS = { 0: "enrolled", 1: "inactive", 2: "withdrawn", "-1": "pre-registered" };
  const PACE = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 850;   // the work itself takes milliseconds

  const warehouse = createWarehouse();
  const $ = id => document.getElementById(id);
  const wait = ms => new Promise(done => setTimeout(done, ms));

  /** Makes an element. Whatever comes from a file goes in as text, never as HTML. */
  function h(tag, props = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [name, value] of Object.entries(props)) {
      if (value === undefined || value === false) continue;
      if (name.startsWith("on")) el.addEventListener(name.slice(2), value);
      else el.setAttribute(name, value === true ? "" : value);
    }
    put(el, ...kids);
    return el;
  }
  const put = (el, ...kids) => el.replaceChildren(...kids.flat(5).filter(kid => kid || kid === 0).map(kid => kid instanceof Node ? kid : String(kid)));
  /** A name such as STUDENTS.ENROLL_STATUS may break after the dot or the underscore, so that it fits on a phone. */
  const soft = text => text.split(/([A-Za-z]+_|[A-Z]{2,}\.)(?=[A-Za-z])/).map((part, i) => i % 2 ? [part, h("wbr")] : part);

  // The month and the day stay on one line.
  const inWords = (day, parts) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...parts }).format(new Date(`${day}T00:00:00Z`)).replace(/ (?=\d)/, "\u00a0");
  const weekday = day => inWords(day, { weekday: "long" });
  const monthDay = day => inWords(day, { month: "long", day: "numeric" });
  const fullDay = day => inWords(day, { month: "long", day: "numeric", year: "numeric" });
  const groups = hash => hash.slice(0, 16).match(/.{4}/g).join(" ");

  /** Tells a screen reader what has just happened. */
  function say(text) {
    $("say").textContent = "";
    setTimeout(() => { $("say").textContent = text; }, 60);
  }

  /* ---------- the files ---------- */

  const fetched = new Map();
  function fetchBytes(folder, file) {
    const path = `files/${folder}/${file}.txt`;
    if (!fetched.has(path)) fetched.set(path, fetch(path).then(async answer => {
      if (!answer.ok) throw new Error(`${path} ${answer.status}`);
      return new Uint8Array(await answer.arrayBuffer());
    }).catch(error => { fetched.delete(path); throw error; }));
    return fetched.get(path);
  }

  /** The files of a night. Schools and Terms came once, on Monday, and go in with the first night that is loaded. */
  async function filesOf(night, broken) {
    const files = {
      Students: broken === "never" ? undefined : fetchBytes(broken ? `${night}-${broken}` : night, "Students"),
      ReEnrollments: fetchBytes(night, "ReEnrollments"),
    };
    if (!warehouse.lastFiles(night).Schools) for (const file of ["Schools", "Terms"]) files[file] = fetchBytes(NIGHTS[0], file);
    const names = Object.keys(files), bytes = await Promise.all(Object.values(files));
    return Object.fromEntries(names.map((name, i) => [name, bytes[i]]));
  }

  const missingNights = () => NIGHTS.filter(night => !warehouse.archive.has(night));

  /** Loads what is missing of Monday to Thursday, without the show. Gives back the last load, if there was one. */
  async function loadMissingNights() {
    let outcome;
    for (const night of missingNights()) {
      const files = await filesOf(night);
      if (!warehouse.archive.has(night)) outcome = warehouse.load(night, files);     // on a slow line another press may have been faster
    }
    return outcome;
  }

  /* ---------- words for what is in the tables ---------- */

  const studentsNow = tables => [...tables.Students.values()].filter(versions => versions.at(-1).inFile).length;
  const schools = () => [...warehouse.tables().Schools.values()].map(versions => versions.at(-1).row);
  const schoolName = number => schools().find(s => s.school_number === number)?.name ?? `School ${number}, not in Schools.txt`;
  const schoolShort = number => schools().find(s => s.school_number === number)?.abbreviation ?? `School ${number}`;
  const grade = g => g === 0 ? "kindergarten" : g === 99 ? "graduated" : `grade ${g}`;
  const fullName = row => `${row.first_name} ${row.last_name}`;
  const upper = text => text[0].toUpperCase() + text.slice(1);

  const FIELD = {
    first_name: "first name", last_name: "last name", middle_name: "middle name", grade_level: "grade", schoolid: "school",
    enroll_status: "status", entrydate: "entry date", entrycode: "entry code", exitdate: "exit date", exitcode: "exit code",
    prevstudentid: "previous student ID", schoolentrydate: "first day at this school", classof: "graduation year",
  };
  const value = (field, row) => {
    const v = row[field];
    if (v === null) return "blank";
    if (field === "schoolid") return schoolShort(v);
    if (field === "enroll_status") return STATUS[v] ?? v;
    return LAYOUT.Students[field.toUpperCase()] === DATE ? fullDay(v) : v;
  };
  // What a reader wants to hear first. The rest is counted.
  const TELLING = ["schoolid", "enroll_status", "grade_level", "last_name", "first_name", "middle_name", "exitdate", "prevstudentid"];
  function whatChanged(was, now) {
    const fields = changedFields(was, now), told = TELLING.filter(f => fields.includes(f));
    return list((told.length ? told : fields).map(f => `${FIELD[f] ?? f} from ${value(f, was)} to ${value(f, now)}`));
  }

  /* ---------- the five steps of one load ---------- */

  const high = byte => byte > 127;
  const hex = byte => byte.toString(16).toUpperCase();
  const idOf = line => Number(windows1252.decode(line.subarray(0, line.indexOf(9))));

  /** Bytes as they are in the file: a bar for each tab, a block for the carriage return, a number for a byte beyond ASCII.
      A line breaks only after a bar, never inside a value. */
  function showBytes(bytes, ends = true) {
    const cells = [h("span")];
    for (const b of bytes) {
      cells.at(-1).append(b === 9 ? h("i", { class: "tab" }, " ") : high(b) ? h("b", {}, hex(b)) : String.fromCharCode(b));
      if (b === 9) cells.push(h("span"));
    }
    if (ends) cells.at(-1).append(h("i", { class: "return" }));
    cells.forEach(cell => cell.normalize());
    return h("code", { class: "bytes" }, cells.map(cell => [cell, h("wbr")]));
  }

  /** One row worth showing: changed tonight, with a letter that needs converting. */
  function sampleRow({ data, result }) {
    const rows = data.Students.lines.slice(1), special = rows.filter(line => line.some(high));
    const changed = new Set(result?.Students.changes.map(c => c.id));
    return special.find(line => changed.has(idOf(line))) ?? special[0] ?? rows[0];
  }

  function tellReceived(outcome) {
    const { files } = outcome, sizes = list(Object.entries(files).map(([file, bytes]) => `${file}.txt with ${count(bytes.length)} bytes`));
    return [
      h("p", {}, `${sizes}. ${files.Schools ? "All" : "Both"} are in the archive exactly as they came.`),
      files.Schools && h("p", {}, "Schools.txt and Terms.txt come once or twice a year. These came on January 4."),
      h("figure", {}, showBytes(sampleRow(outcome)), h("figcaption", {}, "One row, byte by byte. A green bar is a tab. The red block is the carriage return that ends the row.")),
    ];
  }

  const tellChecks = ({ checks }) => h("dl", { class: "checks" }, checks.map(({ name, state, says }) =>
    h("div", { "data-state": state }, h("dt", {}, name), h("dd", {}, state === "failed" && h("strong", {}, "Failed. "), soft(says.join(" "))))));

  function tellConverted(outcome) {
    const { files, data } = outcome, line = sampleRow(outcome), all = files.Students.filter(high);
    const lost = all.filter(b => b < 160).length, cells = [];
    for (let start = 0, i = 0; i <= line.length; i++) if (i === line.length || line[i] === 9) { cells.push(line.subarray(start, i)); start = i + 1; }
    const { bad, total } = data.Students;
    return [
      h("p", {}, `${count(all.length)} letters in Students.txt need care, such as é and ’. All become UTF-8. A loader that expects ISO-8859-1 would lose ${count(lost)} of them.`),
      h("ul", { class: "letters" }, cells.filter(cell => cell.some(high)).map(cell =>
        h("li", {}, showBytes(cell, false), h("span", { class: "becomes" }, " becomes "), h("strong", {}, windows1252.decode(cell))))),
      bad.length ? h("div", { class: "aside" }, h("p", {}, h("strong", {}, `${bad.length} rows are set aside. The other ${count(total - bad.length)} load.`)),
        h("ul", {}, bad.map(b => h("li", {}, `Line ${b.line}: ${b.why}.`))), h("p", {}, "The last good record of each student stays, and an alert names the lines."))
        : h("p", {}, "Quote marks stay plain text. Blanks stay blank. Codes keep their leading zeros."),
    ];
  }

  const personButton = (id, row, night) => h("button", { type: "button", class: "person", onclick: () => showPerson(id, night) }, fullName(row));

  function tellCompared({ night, result }) {
    const { changes, touched, waiting } = result.Students, past = result.ReEnrollments, before = warehouse.nights().filter(n => n < night).at(-1);
    if (!before) return [h("p", {}, `Nothing was here before, so every record is new. We do not invent older history: every version starts on ${monthDay(night)}.`)];
    const was = id => warehouse.tablesAfter(before).Students.get(id).at(-1).row;
    const of = kind => changes.filter(c => c.kind === kind), named = ({ id, row }) => personButton(id, row, night);
    const together = (kind, start, end = "") => of(kind).length > 0 && h("p", {}, h("strong", {}, start), " ",
      of(kind).map((c, i, all) => [i ? (i === all.length - 1 ? " and " : ", ") : "", named(c)]), ".", end);
    const taken = past.changes.filter(c => c.kind === "gone").length, fixed = past.changes.filter(c => c.kind === "changed").length;
    return [
      h("ul", { class: "people" }, of("changed").map(c => h("li", {}, named(c), `: ${whatChanged(was(c.id), c.row)}`))),
      together("back", "Back in the file:"),
      together("new", "New:"),
      together("gone", "No longer in the file:", " The last known values stay."),
      touched > 0 && h("p", {}, `${count(touched)} more records have a new TRANSACTION_DATE and nothing else. They make no new version.`),
      (fixed > 0 || taken > 0) && h("p", {}, `CIE corrected ${plural(fixed, "past enrollment")} and took out ${taken}. The earlier versions stay.`),
      waiting > 0 && h("p", {}, `${count(waiting)} students of the last night are not among the good rows. ${NOBODY_IS_GONE}`),
    ];
  }

  function tellLoaded({ data, result, later }) {
    const { opened, closed, rows, keys } = result.Students, past = [...data.ReEnrollments.rows.values()];
    const known = new Set(schools().map(s => s.school_number)), away = past.filter(r => !HERON_SCHOOLS.includes(r.schoolid)).length;
    const lost = past.filter(r => !known.has(r.schoolid)).length, seen = new Set(), twice = new Set();
    for (const { state_studentnumber: n } of data.Students.rows.values()) (seen.has(n) ? twice : seen).add(n);
    return [
      h("p", {}, `${plural(opened, "version")} opened and ${count(closed)} closed, in one step. dim_student_history now holds ${count(rows)} rows for ${count(keys)} students. Each student has one open version, and no two versions share a day.`),
      h("p", {}, `Flagged for staff, never dropped: ${count(away)} past enrollments at other schools, ${lost} of them at a school that Schools.txt does not list, and ${plural(twice.size, "state number")} on two students.`),
      later.length > 0 && h("p", {}, `${list(later.map(weekday))} came later, so ${later.length > 1 ? "they were" : "it was"} played again on top.`),
    ];
  }

  /* ---------- a panel with the result, and a stage with the steps beside it ---------- */

  function makePanel() {
    const which = h("p", { class: "which" }), word = h("p", { class: "word" }), body = h("div", { class: "body" });
    const meter = h("div", { class: "meter", "aria-hidden": "true" }, STEPS.map(() => h("i")));
    const el = h("div", { class: "panel" }, h("div", { class: "inner" }, which, word, meter, body));
    /** `reached` counts the steps that ran. In a held load the last of them is the one that failed. */
    const set = (state, title, text, reached, ...more) => {
      el.dataset.state = state;
      put(which, title); put(word, text); put(body, ...more);
      [...meter.children].forEach((part, i) => { part.dataset.state = i >= reached ? "waiting" : state === "held" && i === reached - 1 ? "failed" : "done"; });
    };
    return { el, set };
  }

  function makeStage(root) {
    const panel = makePanel();
    const steps = STEPS.map(([name]) => h("li", {}, h("h3", {}, name), h("div", { class: "told" })));
    const setStep = (i, state, told) => {
      steps[i].dataset.state = state;
      if (told) put(steps[i].lastChild, told);
    };
    const clear = () => STEPS.forEach(([, idle], i) => setStep(i, "waiting", h("p", {}, idle)));
    clear();
    put(root, panel.el, h("ol", { class: "steps" }, steps));

    /** Shows a load that has already happened, one step at a time. `alive` turns false when a newer one starts. */
    async function show(outcome, alive, pace, ending) {
      const title = `${weekday(outcome.night)}, ${monthDay(outcome.night)}`;
      const tell = [tellReceived, tellChecks, tellConverted, tellCompared, tellLoaded];
      clear();
      for (let i = 0; i < STEPS.length; i++) {
        panel.set("running", title, STEPS[i][0], i + 1);
        setStep(i, "running", tell[i](outcome));
        if (pace) await wait(pace);
        if (!alive()) return false;
        setStep(i, "done");
      }
      panel.set("loaded", title, outcome.same === undefined ? "Loaded" : "Loaded Again", STEPS.length, ending(outcome));
      return true;
    }
    return { panel, show };
  }

  const numbers = ({ added, changed, same, gone }) => h("dl", { class: "numbers" },
    [["New", added], ["Changed", changed], ["Unchanged", same], ["Gone", gone]].map(([name, n]) => h("div", {}, h("dt", {}, name), h("dd", {}, count(n)))));
  const inShort = ({ added, changed, same, gone }) => `${count(added)}\u00a0new, ${count(changed)}\u00a0changed, ${count(same)}\u00a0unchanged, ${count(gone)}\u00a0gone`;

  function tellResult({ result, same }, button) {
    const past = result.ReEnrollments;
    return [
      numbers(result.Students),
      button,
      h("p", {}, `Those are the students. Past enrollments: ${inShort(past)}.`),
      same && h("p", {}, "The same files gave the same result, down to the last letter."),
    ];
  }

  /* ---------- the week ---------- */

  let running = null, latest = 0, shown = null, fridayHeld = false;
  const stage = makeStage($("stage"));
  const block = (tag, props, name, small) => h(tag, { class: "block", ...props }, h("span", { class: "day" }, name), h("span", { class: "date" }, small), h("span", { class: "state" }));
  const blocks = WEEK.map(night => night === FRIDAY
    ? block("a", { href: "#friday" }, weekday(night), monthDay(night))
    : block("button", { type: "button", onclick: () => pressNight(night) }, weekday(night), monthDay(night)));
  put($("week"), blocks.map(b => h("li", {}, b)));

  /** The button under the result. It goes away while a night loads, so the keyboard moves on to the block of that night. */
  const next = h("button", { type: "button", class: "button", onclick: () => {
    const [night] = missingNights(), block = night ? blocks[WEEK.indexOf(night)] : caseBlocks[0];
    block.focus({ preventScroll: true });
    if (night) pressNight(night);
    else $("friday").scrollIntoView();
  } });

  function paint() {
    WEEK.forEach((night, i) => {
      const loaded = warehouse.archive.has(night), state = running === night ? "running" : loaded ? "loaded" : night === FRIDAY && fridayHeld ? "held" : "waiting";
      blocks[i].dataset.state = state;
      put(blocks[i].lastChild, {
        running: "Loading", held: "Held", loaded: `${count(studentsNow(warehouse.tablesAfter(night)))} students`,
        waiting: night === FRIDAY ? "Try a bad file" : "Not loaded yet",
      }[state]);
    });
    const [following] = missingNights();
    put(next, following ? `Load ${weekday(following)}` : "Now Try a Bad File");
    paintAgain(); paintWho(); paintAnswer(); paintTables();
  }

  const ending = outcome => tellResult(outcome, next);

  /** Puts the end of a load on the stage at once, without the show. `el` stays where it is on the screen, whatever grows above it. */
  function settle(outcome, el) {
    const top = el.getBoundingClientRect().top;
    ++latest;
    running = null;
    day = null;
    shown = outcome;
    if (outcome) stage.show(outcome, () => true, 0, ending);
    paint();
    scrollBy({ top: el.getBoundingClientRect().top - top, behavior: "instant" });
  }

  function bringUp(el) {
    const box = el.getBoundingClientRect();
    if (box.top < 0 || box.top > innerHeight * 0.35) el.scrollIntoView({ block: "start" });
  }

  async function pressNight(night) {
    const mine = ++latest, alive = () => mine === latest;
    running = night;
    fridayHeld = false;
    stage.panel.set("running", `${weekday(night)}, ${monthDay(night)}`, STEPS[0][0], 0);
    paint();
    bringUp(innerWidth < 900 ? stage.panel.el : $("week"));
    say(`Loading ${weekday(night)}.`);
    try {
      const files = warehouse.archive.has(night) ? null : await filesOf(night), isIn = warehouse.archive.has(night);
      if (!alive() && isIn) return;
      const outcome = isIn ? await warehouse.again(night) : warehouse.load(night, files);
      if (!alive()) return paint();            // another night was pressed in the meantime: this one is in, without the show
      shown = outcome;
      if (!await stage.show(outcome, alive, PACE, ending)) return;
      running = null;
      day = null;
      paint();
      say(`${weekday(night)} is loaded. Students: ${inShort(outcome.result.Students)}.`);
    } catch (error) { if (alive()) failed(stage.panel, error); }
  }

  function failed(panel, error) {
    console.warn(error);
    running = null;
    panel.set("held", "The page could not fetch a file", "Try Again", 0, h("p", {}, "Check your connection and press the same button once more. Nothing was changed."));
    paint();
    say("The page could not fetch a file. Nothing was changed.");
  }

  /* ---------- Friday ---------- */

  const CASES = [
    ["empty", "Empty", "The file has no bytes at all"], ["cut", "Cut in Half", "The transfer breaks off"],
    ["renamed", "Column Renamed", "The status has a new name"], ["missing", "Column Missing", "The exit date is not there"],
    ["never", "Never Comes", "CIE sends nothing"],
  ];
  const caseBlocks = CASES.map(([kind, name, small]) => block("button", { type: "button", "aria-pressed": "false", onclick: () => pressCase(kind) }, name, small));
  put($("cases"), caseBlocks.map(b => h("li", {}, b)));
  const paintCases = (chosen, state) => caseBlocks.forEach((b, i) => {
    const on = CASES[i][0] === chosen;
    b.setAttribute("aria-pressed", String(on));
    b.dataset.state = on ? state : "waiting";
    const [offer, busy] = CASES[i][0] === "never" ? [`Wait until ${SET_TIME}`, "Waiting"] : ["Send this file", "Checking"];
    put(b.lastChild, on ? { running: busy, held: "Held", loaded: "Now loaded" }[state] : offer);
  });
  paintCases();

  /** What a loader without checks would have done with the same file. */
  function harm(kind, { data }) {
    const now = [...warehouse.tables().Students].filter(([, versions]) => versions.at(-1).inFile).map(([id]) => id);
    return {
      empty: `Loaded anyway, it would have marked all ${count(now.length)} students as gone.`,
      cut: `Loaded anyway, it would have marked ${count(now.filter(id => !data.Students?.rows.has(id)).length)} students as gone.`,
      renamed: "Loaded anyway, it would have left every student without a status.",
      missing: "Loaded anyway, it would have moved every value after EXITDATE into the wrong column.",
      never: "Nothing is lost. Each file holds all students, so the next one catches up.",
    }[kind];
  }

  /** What failed comes first. The other checks take one line. */
  const NUMBER = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
  function tellFailed({ checks }) {
    const failed = checks.filter(c => c.state === "failed"), passed = checks.filter(c => c.state === "passed").map(c => c.name), notRun = CHECKS.length - checks.length;
    return [
      h("h3", {}, `${NUMBER[failed.length]} ${failed.length > 1 ? "Checks" : "Check"} Failed`),
      tellChecks({ checks: failed }),
      passed.length > 0 && h("p", {}, h("strong", {}, "Passed: "), `${list(passed)}.`),
      notRun > 0 && h("p", {}, h("strong", {}, "Not run after that: "), `the other ${NUMBER[notRun].toLowerCase()} checks.`),
    ];
  }

  function mail(kind, { night, failures }, last) {
    const line = (name, text) => h("div", {}, h("dt", {}, name), h("dd", {}, text));
    return h("article", { class: "mail", "aria-label": "The alert mail" },
      h("h3", {}, "This Alert Would Go Out"),
      h("dl", {}, line("From", "loads@example.org"), line("To", "alerts@example.org"),
        line("Subject", `${kind === "never" ? "Late" : "Held"}: Students.txt for ${weekday(night)}, ${monthDay(night)}`)),
      h("p", {}, `Students.txt for ${weekday(night)}, ${fullDay(night)}, ${kind === "never" ? "has not come" : "was not loaded"}.`),
      h("p", {}, h("strong", {}, "Why: "), soft(failures.join(" "))),
      h("p", {}, h("strong", {}, "What you have: "), `${weekday(last)}’s data, complete. Reports keep working.`),
      h("p", {}, h("strong", {}, "What to do: "), kind === "never" ? "Ask CIE when it will come. It loads by itself when it does."
        : "Ask CIE to send it again. The right file loads by itself. If this file is right after all, a named person can release it with a written reason."),
      h("p", {}, `Run ${runId(night)}. This message holds counts only, never student data. The same text goes to your Google Chat space.`));
  }

  let fridayRun = 0;
  const friday = `${weekday(FRIDAY)}, ${monthDay(FRIDAY)}`, fridayPanel = makePanel();
  fridayPanel.el.tabIndex = -1;

  async function pressCase(kind) {
    const mine = ++fridayRun, alive = () => mine === fridayRun, stopsAt = kind === "never" ? 1 : 2;
    if (running) settle(shown, $("cases"));    // a night that is still being shown is finished at once
    paintCases(kind, "running");
    fridayPanel.set("running", friday, STEPS[0][0], 0);
    put($("held"), h("div", { class: "slab alone" }, fridayPanel.el));
    const bringResult = () => bringUp(innerWidth < 900 ? fridayPanel.el : $("cases"));
    bringResult();
    say(`${friday}. ${CASES.find(c => c[0] === kind)[1]}.`);
    try {
      const caughtUp = await loadMissingNights(), files = await filesOf(FRIDAY, kind);
      if (caughtUp) { settle(caughtUp, $("cases")); bringResult(); }
      const last = warehouse.nights().at(-1), was = warehouse.tables(), outcome = warehouse.load(FRIDAY, files), is = warehouse.tables();
      const before = await fingerprint(was), after = await fingerprint(is);
      for (let step = 1; step <= stopsAt && alive(); step++) {
        fridayPanel.set("running", friday, STEPS[step - 1][0], step);
        if (PACE) await wait(PACE);
      }
      if (!alive()) return;
      fridayHeld = true;
      paint();
      paintCases(kind, "held");
      fridayPanel.set("held", friday, "Held", stopsAt, h("p", {}, `Stopped at step ${stopsAt} of 5: ${STEPS[stopsAt - 1][0]}.`),
        h("p", { class: "why" }, soft(outcome.failures[0])), h("p", {}, harm(kind, outcome)));
      put($("held"),
        h("div", { class: "slab wide" }, fridayPanel.el, h("div", { class: "stays" },
          h("h3", {}, `${weekday(last)}’s Data Stays`),
          h("p", { class: "big" }, count(studentsNow(warehouse.tables())), h("span", {}, " students")),
          h("p", {}, before === after ? "Not one row changed. The fingerprint of all four tables is the same before and after:" : "The tables changed. This must not happen."),
          h("p", {}, h("code", {}, groups(after))),
          h("button", { type: "button", class: "button", onclick: () => sendRight(kind) }, "Send the Right File"))),
        h("div", { class: "slab wide" }, h("div", { class: "letter" }, mail(kind, outcome, last)),
          h("div", { class: "seen" }, tellFailed(outcome))));
      say(`Held. ${outcome.failures[0]} ${weekday(last)}’s data stays.`);
    } catch (error) { if (alive()) { failed(fridayPanel, error); paintCases(); } }
  }

  async function sendRight(kind) {
    const mine = ++fridayRun, alive = () => mine === fridayRun, slab = h("div", { class: "slab" }), right = makeStage(slab);
    paintCases(kind, "running");
    right.panel.set("running", friday, STEPS[0][0], 0);
    put($("held"), slab);
    right.panel.el.tabIndex = -1;
    right.panel.el.focus({ preventScroll: true });
    bringUp(innerWidth < 900 ? right.panel.el : $("cases"));
    say("The right file is loading.");
    try {
      const outcome = warehouse.load(FRIDAY, await filesOf(FRIDAY));
      fridayHeld = false;
      day = null;
      paint();
      if (!await right.show(outcome, alive, PACE, done => [h("p", { class: "why" }, "The right file came, and Friday is whole."), tellResult(done)])) return;
      paintCases(kind, "loaded");
      say(`Friday is loaded. Students: ${inShort(outcome.result.Students)}.`);
    } catch (error) { if (alive()) { failed(right.panel, error); paintCases(); } }
  }

  /* ---------- run a past night again ---------- */

  /** For the parts further down that need nights which are not loaded yet. */
  function loadTheRest() {
    const missing = missingNights(), none = missing.length === NIGHTS.length;
    const words = h("p", {}, none ? "No night is loaded yet." : `Not loaded yet: ${list(missing.map(weekday))}.`);
    const button = h("button", { type: "button", class: "button", onclick: async () => {
      if (button.getAttribute("aria-disabled")) return;
      const section = button.closest("section");
      button.setAttribute("aria-disabled", "true");
      put(button, "Loading");
      try {
        settle(await loadMissingNights(), section);
        say("All four nights are loaded.");
        section.querySelector("button, select").focus({ preventScroll: true });
      } catch (error) {
        console.warn(error);
        button.removeAttribute("aria-disabled");
        put(button, "Try Again");
        put(words, "The page could not fetch a file. Check your connection.");
        say(words.textContent);
      }
    } }, none ? "Load All Four Nights" : missing.length > 1 ? "Load Them Now" : "Load It Now");
    return [words, button];
  }

  function paintAgain() {
    const nights = warehouse.nights(), box = $("again-nights");
    if (box.dataset.nights === nights.join()) return;
    box.dataset.nights = nights.join();
    put($("again-result"));
    put(box, nights.length ? nights.map(night => h("button", { type: "button", class: "button", "data-night": night, onclick: () => pressAgain(night) }, weekday(night)))
      : loadTheRest());
  }

  async function pressAgain(night) {
    const { before, now, rowsBefore, rowsNow, same, later } = await warehouse.again(night), earlier = warehouse.nights().filter(n => n < night).at(-1);
    for (const b of $("again-nights").querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.night === night));
    const column = (name, rows, print) => h("div", {}, h("h3", {}, name), h("p", { class: "big" }, count(rows), h("span", {}, " rows")), h("code", {}, groups(print)));
    put($("again-result"),
      h("div", { class: "verdict", "data-state": same ? "loaded" : "held" },
        h("p", { class: "word" }, same ? "The Same Result" : "A Different Result"),
        h("p", {}, `${earlier ? `The history went back to the evening of ${weekday(earlier)}` : "The tables were emptied"}. Then ${list([night, ...later].map(weekday))} ${later.length ? "were" : "was"} loaded from the archive.`)),
      h("div", { class: "two" }, column("Before", rowsBefore, before), column("After", rowsNow, now),
        h("p", {}, "The fingerprint covers every value in all four tables. One changed letter would give a different one.")));
    paintTables();
    if (innerWidth < 992) bringUp($("again-result"));
    say(`${weekday(night)} ran again. ${same ? "The result is the same." : "The result is different."}`);
  }

  /* ---------- the history of one student ---------- */

  const STORIES = [
    [9004195, "Changed schools on Tuesday"], [9004236, "Name corrected on Tuesday"], [9004251, "Withdrew, then left the file"],
    [9004274, "Left the file without a word"], [9004230, "Left the file and came back"], [9004297, "A past enrollment was corrected"],
    [9004303, "A past enrollment was taken out"], [9004322, "A broken row on Thursday"], [9004182, "Nothing changed all week"],
  ];
  const FIRST_DAY = "2020-08-24";              // the earliest entry date in the sample files
  let person = null, day = null;
  const newest = id => warehouse.tables().Students.get(id).at(-1).row;

  const picker = h("select", { id: "student", onchange: () => { person = Number(picker.value); paintAnswer(); tellAnswer(); } });
  const dayNote = h("p", { id: "day-note" });
  const dayInput = h("input", { type: "date", id: "day", min: FIRST_DAY, "aria-describedby": "day-note",
    onchange: () => { if (dayInput.value && dayInput.validity.valid) { day = dayInput.value; paintAnswer(); tellAnswer(); } },
    onblur: () => {   // a day that is not in the files goes back to the one shown, and the line below the field says why
      if (dayInput.value === day) return;
      dayInput.value = day;
      noteDays(true);
      say(dayNote.textContent);
    } });
  function noteDays(wrong) {
    dayNote.dataset.wrong = wrong;
    dayNote.textContent = `${wrong ? "Pick a day from" : "The loaded files cover"} ${fullDay(FIRST_DAY)} to ${fullDay(warehouse.nights().at(-1))}.`;
  }
  const stories = h("ul", { class: "stories" }), rest = h("div", { class: "rest" });

  function showPerson(id, night) {
    person = id;
    day = night;
    paintAnswer();
    $("history").scrollIntoView();
    $("said").focus({ preventScroll: true });
  }
  const tellAnswer = () => say($("said").textContent);

  function paintWho() {
    const nights = warehouse.nights();
    if (!nights.length) { put($("who"), loadTheRest()); return; }
    const all = [...warehouse.tables().Students.keys()].map(id => [id, newest(id)]);
    all.sort(([, a], [, b]) => `${a.last_name} ${a.first_name}`.localeCompare(`${b.last_name} ${b.first_name}`, "en"));
    if (!warehouse.tables().Students.has(person)) person = all.find(([, row]) => row.student_number === STORIES[0][0])?.[0] ?? all[0][0];
    put(picker, all.map(([id, row]) => h("option", { value: id }, `${row.last_name}, ${row.first_name}`)));
    put(stories, STORIES.map(([number, story]) => {
      const found = all.find(([, row]) => row.student_number === number);
      return found && h("li", {}, h("button", { type: "button", "data-id": found[0], onclick: () => {
        person = found[0];
        paintAnswer();
        tellAnswer();
        if (innerWidth < 1200) bringUp($("answer"));
      } }, h("strong", {}, fullName(found[1])), " ", h("span", {}, story)));
    }));
    put(rest, missingNights().length > 0 && loadTheRest());
    if (!$("student")) put($("who"), rest, stories, h("div", { class: "pick" },
      h("div", {}, h("label", { for: "student" }, "Any other student"), picker),
      h("div", {}, h("label", { for: "day" }, `Any day since ${inWords(FIRST_DAY, { month: "long", year: "numeric" })}`), dayInput, dayNote)));
    dayInput.max = nights.at(-1);
  }

  const where = version => version.inFile ? `${schoolName(version.row.schoolid)}` : "No longer in the file";
  const state = version => version.inFile ? `${upper(grade(version.row.grade_level))}, ${STATUS[version.row.enroll_status]}`
    : `Last known: ${schoolShort(version.row.schoolid)}, ${grade(version.row.grade_level)}, ${STATUS[version.row.enroll_status]}`;

  function paintAnswer() {
    const tables = warehouse.tables(), nights = warehouse.nights();
    $("answer").hidden = !nights.length;
    if (!nights.length) return;
    day ??= nights.at(-1);
    if (day > nights.at(-1)) day = nights.at(-1);
    picker.value = person;
    dayInput.value = day;
    noteDays(false);
    for (const b of stories.querySelectorAll("button")) b.setAttribute("aria-pressed", String(Number(b.dataset.id) === person));

    const versions = tables.Students.get(person), answer = asOf(tables, person, day), name = fullName(newest(person));
    const { version, enrollment } = answer;
    const [place, detail, source] = version
      ? [where(version), state(version), `From version ${versions.indexOf(version) + 1} of ${versions.length} in the dated history.`]
      : [enrollment ? schoolName(enrollment.schoolid) : "No enrollment on that day", enrollment ? upper(grade(enrollment.grade_level)) : "CIE’s files name no school for it.",
        `This student’s nightly history starts on ${fullDay(versions[0].from)}. For earlier days the page uses the entry and exit dates in CIE’s files.`];

    const strip = h("ol", { class: "days" }, WEEK.map(night => h("li", {}, h("button", {
      type: "button", "aria-pressed": String(night === day), "aria-label": fullDay(night), disabled: !nights.includes(night), "data-day": night,
      onclick: () => { day = night; paintAnswer(); $("answer").querySelector(`[data-day="${night}"]`).focus(); tellAnswer(); },
    }, h("span", { class: "long" }, weekday(night)), h("span", { class: "short" }, inWords(night, { weekday: "short" })), " ", h("span", {}, inWords(night, { day: "numeric" }))))));
    const spans = h("ol", { class: "spans" }, versions.map(v => {
      const from = WEEK.indexOf(v.from), last = v.current ? WEEK.indexOf(nights.at(-1)) : WEEK.indexOf(v.to);
      const li = h("li", { "data-school": v.inFile ? v.row.schoolid : "none", "data-on": v === version },
        h("strong", {}, v.inFile ? schoolShort(v.row.schoolid) : "Not in file"), h("span", {}, v.inFile ? `${upper(grade(v.row.grade_level))}, ${STATUS[v.row.enroll_status]}` : "Last values kept"));
      li.style.gridColumn = `${from + 1} / ${last + 2}`;
      return li;
    }));

    const cell = (label, ...kids) => h("td", { role: "cell", "data-label": label }, ...kids);
    const heads = ["effective_from", "effective_to", "is_current", "in_file", "schoolid", "grade_level", "enroll_status", "What Changed"];
    const table = h("table", { role: "table" }, h("caption", {}, "The Rows in dim_student_history"),
      h("thead", { role: "rowgroup" }, h("tr", { role: "row" }, heads.map(name => h("th", { role: "columnheader", scope: "col" }, soft(name))))),
      h("tbody", { role: "rowgroup" }, versions.map((v, i) => h("tr", { role: "row", "data-on": v === version },
        [v.from, v.to, String(v.current).toUpperCase(), String(v.inFile).toUpperCase(), v.row.schoolid, v.row.grade_level, v.row.enroll_status].map((x, c) => cell(heads[c], h("code", {}, x))),
        cell("What Changed", !i ? "First night in the tables" : !v.inFile ? "Left the file. We guess no status."
          : !versions[i - 1].inFile ? "Back in the file" : upper(whatChanged(versions[i - 1].row, v.row)))))));

    const past = [...tables.ReEnrollments.values()].filter(vs => vs[0].row.studentid === person).sort((a, b) => a.at(-1).row.entrydate < b.at(-1).row.entrydate ? 1 : -1);
    const during = r => `${fullDay(r.entrydate)} to ${fullDay(r.exitdate)}`;
    put($("answer"),
      h("div", { class: "verdict" }, h("p", { class: "when" }, `${name} on ${weekday(day)}, ${fullDay(day)}`),
        h("h3", { id: "said", tabindex: "-1" }, h("span", { class: "sr" }, `${name}, ${fullDay(day)}: `), place), h("p", { class: "detail" }, detail), h("p", {}, source)),
      h("div", { class: "strip" }, strip, spans),
      table,
      h("div", { class: "past" }, h("h4", {}, "Past Enrollments"), past.length ? h("ul", {}, past.map(vs => {
        const { row, current, to } = vs.at(-1), corrected = vs.length > 1 && vs.at(-2);
        return h("li", { "data-gone": !current }, h("strong", {}, `${upper(grade(row.grade_level))}, ${schoolName(row.schoolid)}`), h("span", {}, during(row)),
          !HERON_SCHOOLS.includes(row.schoolid) && h("span", {}, "Flagged: not one of the Institute’s schools"),
          corrected && h("span", {}, `Until ${monthDay(corrected.to)} the file said ${during(corrected.row)}`),
          !current && h("span", {}, `CIE took it out. It was in the file until ${monthDay(to)}.`));
      })) : h("p", {}, "None in the files.")),
      h("div", { class: "ask" }, h("h4", {}, "The Same Question in BigQuery"), h("pre", {}, h("code", {}, version ? askHistory() : askDates()))));
  }

  const askHistory = () => `SELECT schoolid, grade_level,
  enroll_status, in_file
FROM warehouse.dim_student_history
WHERE id = ${person}
  AND DATE '${day}'
    BETWEEN effective_from AND effective_to;`;

  /** For a day before the first load: the dates CIE sent, in the past enrollments and in the first version of the student. */
  const askDates = () => `SELECT schoolid, grade_level
FROM (
  SELECT schoolid, grade_level,
    entrydate, exitdate
  FROM warehouse.fact_enrollment_history
  WHERE studentid = ${person} AND is_current
  UNION ALL
  SELECT schoolid, grade_level,
    entrydate, exitdate
  FROM warehouse.dim_student_history
  WHERE id = ${person} AND effective_from
    = DATE '${warehouse.tables().Students.get(person)[0].from}'
)
WHERE DATE '${day}' BETWEEN entrydate
  AND IFNULL(exitdate, DATE '9999-12-31')
ORDER BY entrydate DESC
LIMIT 1;`;

  /* ---------- the tables, the SQL and the record of runs ---------- */

  const HOLDS = {
    Students: "One row for each version of a student", ReEnrollments: "Past enrollments, with every correction",
    Schools: "Every school in the district, the Institute’s two marked", Terms: "School years and semesters",
  };
  function paintTables() {
    const tables = warehouse.tables(), rows = file => [...tables[file].values()].reduce((n, versions) => n + versions.length, 0);
    const line = (name, n, holds) => h("div", {}, h("dt", {}, soft(name)), h("dd", {}, h("strong", {}, count(n)), h("span", {}, holds)));
    put($("fills"), Object.keys(TABLE).map(file => line(`warehouse.${TABLE[file]}`, rows(file), HOLDS[file])),
      line("landing", warehouse.rowsReceived(), "Every row of every night, as CIE sent it"), line("ops", warehouse.log.length, "One row for each run"));
    put($("log"), warehouse.log.length ? warehouse.log.slice(-6).reverse().map(run => h("li", {}, h("code", {}, run.run), " ",
      run.held ? ["Held. ", soft(run.why)] : `${run.reason === "again" ? "Loaded again" : "Loaded"}. ${upper(inShort(run.result.Students))}.`)) : h("li", {}, "No run yet."));
  }

  const width = Math.max(...columnsOf("Students").map(c => c.field.length)) + 2;
  const HISTORY = [["effective_from", DATE], ["effective_to", DATE], ["is_current", "BOOL"], ["in_file", "BOOL"], ["batch_run_id", STRING]];
  $("create").textContent = [
    "CREATE TABLE warehouse.dim_student_history (",
    ...columnsOf("Students").map(({ field, type }) => `  ${field.padEnd(width)}${type}${field === "id" ? " NOT NULL" : ""},`),
    ...HISTORY.map(([field, type]) => `  ${field.padEnd(width)}${type} NOT NULL,`),
    "  PRIMARY KEY (id, effective_from)",
    "    NOT ENFORCED",
    ")",
    "CLUSTER BY id;",
  ].join("\n");

  /* ---------- a file of your own ---------- */

  async function openOwn(chosen) {
    const out = $("own-result");
    if (chosen.size > 50e6) return put(out, h("p", {}, "This file is larger than 50 MB. The page stops there."));
    const bytes = new Uint8Array(await chosen.arrayBuffer());
    const first = windows1252.decode(bytes.subarray(0, 200)).toUpperCase();
    const file = Object.keys(LAYOUT).find(name => first.startsWith(`${name.toUpperCase()}.`));
    const panel = (state, word, ...more) => put(out, h("div", { class: "slab" }, h("div", { class: "panel", "data-state": state }, h("div", { class: "inner" },
      h("p", { class: "which" }, `${chosen.name}, ${count(bytes.length)} bytes`), h("p", { class: "word", id: "own-word", tabindex: "-1" }, word), ...more)), h("div", { class: "found" })));
    if (!file) {
      const why = bytes.length ? "The first line is not the header of Students, ReEnrollments, Schools or Terms." : "The file has 0 bytes.";
      panel("held", "Would Be Held", h("p", { class: "why" }, why));
      put(out.querySelector(".found"), h("p", {}, "Take one of the sample files to see the layout. The first column has to be called STUDENTS.ID, REENROLLMENTS.ID, SCHOOLS.DCID or TERMS.DCID."));
    } else {
      const last = warehouse.lastFiles(warehouse.nights().at(-1));
      const { checks, data, failures } = judge({ [file]: bytes }, last), found = checks[2]?.state === "passed" ? data[file] : null, rows = found ? [...found.rows.values()] : [];
      const against = !failures.length && warehouse.nights().length > 0 && warehouse.preview(file, found);
      panel(failures.length ? "held" : "loaded", failures.length ? "Would Be Held" : "Would Load",
        h("p", { class: "why" }, failures[0] ? soft(failures[0]) : `All checks passed. ${plural(rows.length, "row")} can be read as ${file}.`),
        against && [h("p", {}, `Compared with the tables on this page, ${monthDay(warehouse.nights().at(-1))}:`), numbers(against),
          against.waiting > 0 && h("p", {}, `${plural(against.waiting, "record")} of that night ${against.waiting === 1 ? "is" : "are"} not among the good rows. ${NOBODY_IS_GONE}`)]);
      put(out.querySelector(".found"), tellChecks({ checks }),
        found?.bad.length > 0 && h("div", { class: "aside" }, h("p", {}, h("strong", {}, `${plural(found.bad.length, "row")} set aside`)), h("ul", {}, found.bad.slice(0, 5).map(b => h("li", {}, `Line ${b.line}: ${b.why}.`)))),
        rows.length > 0 && h("div", {}, h("h3", {}, "The First Row, as Read"), h("dl", { class: "record" }, Object.entries(rows[0]).map(([field, v]) =>
          h("div", {}, h("dt", {}, soft(field)), h("dd", {}, v ?? "blank"))))));
    }
    $("own-word").focus({ preventScroll: true });
    bringUp(out);
    say(`${chosen.name}: ${$("own-word").textContent}.`);
  }
  $("own-file").addEventListener("change", event => {
    const [chosen] = event.target.files;
    event.target.value = "";
    if (chosen) openOwn(chosen);
  });

  stage.panel.set("idle", "No night is loaded yet", "Ready", 0, h("p", {}, "Begin with Monday. Any order works, because each file holds every student."), next);
  put($("held"), h("p", { class: "nothing" }, "The result shows here."));
  paint();
  window.nightlyLoad = { warehouse, fingerprint };   // our tests read the tables here
}

if (typeof document !== "undefined") page();

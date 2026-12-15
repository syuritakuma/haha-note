/* 計算処理のテストです。 npm test で実行します。 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, daysBetween, formatDay, leadingBlanksMon, relativeLabel } from "../src/lib/date.js";
import { assetSummary, estimateInheritanceTax, taxOnShare } from "../src/lib/money.js";
import { annualInYear, doneKey, eventsInRange, medRunOut, nextVisit, occurrenceDate, parseMonths, upcoming } from "../src/lib/plan.js";
import { diaryOn, medDone, monthStats, updateDiary } from "../src/lib/diary.js";
import { isDesktop, isEditorDevice } from "../src/lib/device.js";
import { exportedLabel } from "../src/lib/freshness.js";
import { calendarEvent, calendarLink, fromCalendar, nextAnnualDate, parseTime } from "../src/lib/gcal.js";
import { COLLECTIONS } from "../src/lib/schema.js";
import { backupFile, emptyData, normalize, parseBackup, removeItem, upsertItem } from "../src/lib/storage.js";
import { FIXTURE } from "./fixture.js";

const clone = (v) => JSON.parse(JSON.stringify(v));

test("日付の計算", () => {
  assert.equal(addDays("2026-11-13", 59), "2027-01-11");
  assert.equal(daysBetween("2026-11-19", "2026-12-10"), 21);
  assert.equal(relativeLabel("2026-11-20", "2026-11-19"), "明日");
  assert.equal(relativeLabel("2026-11-17", "2026-11-19"), "2日過ぎ");
  assert.equal(formatDay("2026-12-10", "2026-11-19"), "12月10日（木）");
  assert.equal(formatDay("2027-03-15", "2026-11-19"), "2027年3月15日（月）");
});

test("年間の予定の月と日の読み取り", () => {
  assert.deepEqual(parseMonths("2,4,6"), [2, 4, 6]);
  assert.deepEqual(parseMonths("12、1 13 x"), [1, 12]);
  assert.equal(occurrenceDate({ day: "末" }, 2027, 2), "2027-02-28");
  assert.equal(occurrenceDate({ day: "31" }, 2026, 11), "2026-11-30");
  assert.equal(occurrenceDate({ day: "15" }, 2026, 6), "2026-06-15");
  const list = annualInYear([{ id: "a", months: "2,4", day: "15" }], 2026);
  assert.deepEqual(list.map((x) => x.date), ["2026-02-15", "2026-04-15"]);
});

test("お薬がなくなる日の目安は、処方日を1日目として数える", () => {
  assert.equal(medRunOut({ prescribedOn: "2026-11-13", days: 60 }), "2027-01-11");
  assert.equal(medRunOut({ prescribedOn: "2026-11-13", days: 30 }), "2026-12-12");
  assert.equal(medRunOut({ prescribedOn: "2026-11-13" }), null);
});

test("次の通院は、今日以降で一番近い予定", () => {
  const visits = [
    { id: 1, date: "2026-11-01", status: "予定" },
    { id: 2, date: "2026-12-20", status: "予定" },
    { id: 3, date: "2026-12-05", status: "予定" },
    { id: 4, date: "2026-11-25", status: "受診済み" },
  ];
  assert.equal(nextVisit(visits, "2026-11-19").id, 3);
  assert.equal(nextVisit([], "2026-11-19"), null);
});

const data0 = () => normalize(JSON.parse(JSON.stringify(FIXTURE)));

test("ホームの予定には、満期・やること・切れそうなお薬・通院・年間の予定が入る", () => {
  const data = data0();
  const items = upcoming(data, "2026-11-19");
  const titles = items.map((i) => i.title);
  assert.ok(titles.includes("定期預金の満期（1,500,000円）"));
  assert.ok(!titles.some((t) => t.includes("3,000,000円")), "60日より先の満期は出ない");
  assert.ok(titles.includes("予定納税 第2期"));
  assert.ok(titles.includes("固定資産税 第3期"));
  assert.ok(titles.includes("お薬がなくなる目安：薬A"), "30日以内に切れるお薬");
  assert.ok(titles.includes("お薬がなくなる目安：薬B"), "切れたお薬も出る");
  assert.ok(!titles.some((t) => t.includes("薬C")), "終わったお薬は出ない");
  assert.ok(titles.includes("通院：サンプル医院"));
  assert.ok(titles.includes("期限のあるやること"));
  assert.ok(!titles.includes("期限のないやること"));
  assert.equal(nextVisit(data.visits, "2026-11-19").date, "2027-01-14");
  const dates = items.map((i) => i.date);
  assert.deepEqual(dates, [...dates].sort());
});

test("済みにした過去の年間の予定は、ホームから消える", () => {
  const data = data0();
  const key = doneKey("ann1", "2026-10-15");
  assert.ok(upcoming(data, "2026-11-10").some((i) => i.key === key));
  data.doneAnnual[key] = true;
  assert.ok(!upcoming(data, "2026-11-10").some((i) => i.key === key));
});

test("資産の合計は、金額が分かっているものだけを足す", () => {
  const s = assetSummary(data0());
  assert.equal(s.deposits, 5000000);
  assert.equal(s.accounts, 0);
  assert.equal(s.estates, 3500000, "評価額×持分");
  assert.ok(s.missing.includes("普通預金 0000001の残高"));
  assert.ok(s.missing.includes("家の土地の評価額"), "持分が分かっていて評価額だけ無い");
  assert.ok(s.missing.includes("貸している土地の評価額と持分"));
  assert.ok(s.missing.includes("サンプル株の評価額"));

  const data = data0();
  data.estates[1].value = 20000000;
  data.accounts[0].balance = 1000000;
  const s2 = assetSummary(data);
  assert.equal(s2.total, 5000000 + 1000000 + 3500000 + 20000000);
});

test("相続税の試算（速算表）", () => {
  assert.equal(taxOnShare(0), 0);
  assert.equal(taxOnShare(10_000_000), 1_000_000);
  assert.equal(taxOnShare(20_000_000), 2_500_000);
  assert.equal(taxOnShare(80_000_000), 17_000_000);

  // 相続人1人なら基礎控除は3,600万円
  const a = estimateInheritanceTax(30_000_000, { heirs: 1 });
  assert.equal(a.basic, 36_000_000);
  assert.equal(a.tax, 0);
  assert.equal(a.roomLeft, 6_000_000);

  const b = estimateInheritanceTax(56_000_000, { heirs: 1 });
  assert.equal(b.taxable, 20_000_000);
  assert.equal(b.tax, 2_500_000);

  // 生命保険は500万円×人数まで非課税、葬式費用は差し引く
  const c = estimateInheritanceTax(40_000_000, { heirs: 1, insurance: 8_000_000, funeral: 1_000_000 });
  assert.equal(c.net, 42_000_000);
  assert.equal(c.taxable, 6_000_000);
  assert.equal(c.tax, 600_000);

  // 2人なら1人分ずつ速算表にあてて合計する
  const d = estimateInheritanceTax(62_000_000, { heirs: 2 });
  assert.equal(d.taxable, 20_000_000);
  assert.equal(d.tax, 2_000_000);
});

test("追加・更新・削除", () => {
  let data = data0();
  data = upsertItem(data, "todos", { title: "新しいやること" });
  const added = data.todos.at(-1);
  assert.ok(added.id);
  data = upsertItem(data, "todos", { ...added, done: true });
  assert.equal(data.todos.find((t) => t.id === added.id).done, true);
  data = removeItem(data, "todos", added.id);
  assert.ok(!data.todos.some((t) => t.id === added.id));
});

test("データファイルの読み込みと、足りない一覧の補完", () => {
  assert.equal(parseBackup("not json"), null);
  assert.equal(parseBackup(JSON.stringify({ app: "okusuri" })), null);
  const restored = parseBackup(JSON.stringify({ app: "haha-note", asOf: "2026-11-19", todos: [{ id: "x", title: "a" }] }));
  assert.equal(restored.todos.length, 1);
  assert.deepEqual(restored.hospitals, [], "無い一覧は空で補う");
  assert.equal(restored.asOf, "2026-11-19");
  assert.equal(restored.inheritance.heirs, 1);
  assert.equal(parseBackup(JSON.stringify(FIXTURE)).deposits.length, 3);
});

test("アプリには個人のデータを組み込まない（最初は空）", () => {
  const empty = emptyData();
  for (const key of Object.keys(COLLECTIONS)) assert.deepEqual(empty[key], [], `${key} が空ではありません`);
  assert.deepEqual(normalize(null), empty);
});

test("テスト用データの各項目は、項目の表（schema）に沿っている", () => {
  for (const [key, def] of Object.entries(COLLECTIONS)) {
    const allowed = new Set(["id", ...def.fields.map((f) => f.key)]);
    for (const item of FIXTURE[key]) {
      for (const field of Object.keys(item)) assert.ok(allowed.has(field), `${key}.${field} は schema にありません`);
    }
  }
});

test("カレンダー：日付ごとの予定のまとめ", () => {
  const data = data0();
  const map = eventsInRange(data, "2026-12-01", "2026-12-31");
  assert.ok(map.get("2026-12-10").some((e) => e.kind === "deposit"));
  assert.ok(map.get("2026-12-12").some((e) => e.title === "お薬がなくなる目安：薬A"));
  assert.ok(map.get("2026-12-25").some((e) => e.title === "固定資産税 第3期"));
  assert.ok(map.get("2026-12-11").some((e) => e.kind === "todo"));
  assert.ok(!map.has("2026-11-30"), "範囲の外は入らない");
  const jan = eventsInRange(data, "2027-01-14", "2027-01-14");
  assert.equal(jan.get("2027-01-14")[0].title, "通院の予定：サンプル医院");
});

test("日々の記録：1日1件で、書きかえは同じ記録に足される", () => {
  let data = data0();
  data = updateDiary(data, "2026-12-05", { medMorning: true });
  data = updateDiary(data, "2026-12-05", { condition: "良い", medNight: true });
  assert.equal(data.diary.filter((d) => d.date === "2026-12-05").length, 1);
  const rec = diaryOn(data, "2026-12-05");
  assert.equal(rec.condition, "良い");
  assert.equal(medDone(rec), 2);
  assert.equal(diaryOn(data, "2026-12-06"), null);
});

test("日々の記録：月のまとめ（今日より先は数えない）", () => {
  let data = data0();
  data = updateDiary(data, "2026-12-01", { medMorning: true, medNight: true, eyeAm: true, eyePm: true, bpHigh: 130, bpLow: 70 });
  data = updateDiary(data, "2026-12-02", { condition: "ふつう", bpHigh: 140, bpLow: 80 });
  data = updateDiary(data, "2026-12-03", {});
  data = updateDiary(data, "2026-12-20", { medMorning: true });
  const s = monthStats(data, 2026, 12, "2026-12-05");
  assert.equal(s.days, 5);
  assert.equal(s.recorded, 2, "空の記録と未来の日は数えない");
  assert.equal(s.allMeds, 1);
  assert.equal(s.bpHigh, 135);
  assert.equal(s.bpLow, 75);
  assert.equal(monthStats(data, 2026, 11, "2026-12-05").days, 30);
  assert.equal(monthStats(data, 2027, 1, "2026-12-05").days, 0);
});

test("カレンダーは月曜始まり：月の1日の前に空けるマスの数", () => {
  assert.equal(leadingBlanksMon(new Date(2026, 11, 1)), 1, "2026年12月1日は火曜");
  assert.equal(leadingBlanksMon(new Date(2027, 1, 1)), 0, "2027年2月1日は月曜");
  assert.equal(leadingBlanksMon(new Date(2026, 10, 1)), 6, "2026年11月1日は日曜");
});

test("編集できるのはiPhone・iPadとパソコンで、Androidは見るだけ", () => {
  const iphone = { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1", maxTouchPoints: 5 };
  const ipad = { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15", maxTouchPoints: 5 };
  const mac = { userAgent: ipad.userAgent, maxTouchPoints: 0 };
  const macChrome = { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130.0 Safari/537.36", maxTouchPoints: 0 };
  const windows = { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36", maxTouchPoints: 0 };
  const chromebook = { userAgent: "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 Chrome/130.0 Safari/537.36", maxTouchPoints: 0 };
  const android = { userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36", maxTouchPoints: 5 };
  const androidTablet = { userAgent: "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 Chrome/130.0 Safari/537.36", maxTouchPoints: 5 };
  for (const nav of [iphone, ipad, mac, macChrome, windows, chromebook]) assert.equal(isEditorDevice(nav), true, nav.userAgent);
  for (const nav of [android, androidTablet, null]) assert.equal(isEditorDevice(nav), false);
  // パソコンかどうか（開いたときに新しいデータの案内を出すかどうか）
  for (const nav of [mac, macChrome, windows, chromebook]) assert.equal(isDesktop(nav), true, nav.userAgent);
  for (const nav of [iphone, ipad, android, androidTablet, null]) assert.equal(isDesktop(nav), false);
});

test("書き出した日時が残り、書き出すたびに新しくなる", () => {
  const old = normalize({ ...FIXTURE, exportedAt: "2020-01-01T00:00:00.000Z" });
  assert.equal(old.exportedAt, "2020-01-01T00:00:00.000Z");
  const again = parseBackup(backupFile(old, "2026-12-11").text);
  assert.notEqual(again.exportedAt, "2020-01-01T00:00:00.000Z");
  assert.ok(!isNaN(new Date(again.exportedAt)));
});

test("いつ書き出したデータかの表示", () => {
  // 日本時間の12月8日の朝に書き出したものとして作ります
  const at = new Date(2026, 11, 8, 9, 30).toISOString();
  assert.equal(exportedLabel(at, "2026-12-08"), "12月8日（今日）");
  assert.equal(exportedLabel(at, "2026-12-09"), "12月8日（昨日）");
  assert.equal(exportedLabel(at, "2026-12-11"), "12月8日（3日前）");
  assert.equal(exportedLabel(undefined, "2026-12-11"), null);
  assert.equal(exportedLabel("こわれた日付", "2026-12-11"), null);
});

test("Googleカレンダーに追加：時刻の読み取り", () => {
  assert.deepEqual(parseTime("9:30"), [9, 30]);
  assert.deepEqual(parseTime("１４：０５"), [14, 5]);
  assert.deepEqual(parseTime("10時"), [10, 0]);
  assert.equal(parseTime(""), null);
  assert.equal(parseTime("午前中"), null);
});

test("Googleカレンダーに追加：通院は時刻があれば1時間の枠、なければ終日", () => {
  const hospitals = [{ id: "h1", name: "テスト病院", dept: "内科", address: "架空市1-2-3", phone: "000-0000-0000" }];
  const ev = calendarEvent("visits", { date: "2027-01-13", time: "9:30", hospitalId: "h1", title: "再診" }, { hospitals, today: "2026-12-12" });
  assert.equal(ev.title, "母：通院（テスト病院 内科） 再診");
  assert.equal(ev.dates, "20270113T093000/20270113T103000");
  assert.equal(ev.location, "架空市1-2-3");
  assert.match(ev.details, /000-0000-0000/);
  const allDay = calendarEvent("visits", { date: "2027-01-13" }, { hospitals, today: "2026-12-12" });
  assert.equal(allDay.dates, "20270113/20270114");
  assert.equal(calendarEvent("visits", { date: "" }, { hospitals, today: "2026-12-12" }), null);
});

test("Googleカレンダーに追加：年間の予定は次の日から毎年くり返す", () => {
  const item = { title: "固定資産税", months: "4,7,12,2", day: "末" };
  assert.equal(nextAnnualDate(item, "2026-12-12"), "2026-12-31");
  assert.equal(nextAnnualDate(item, "2027-01-01"), "2027-02-28");
  const ev = calendarEvent("annual", item, { today: "2026-12-12" });
  assert.equal(ev.recur, "RRULE:FREQ=YEARLY;BYMONTH=2,4,7,12;BYMONTHDAY=-1");
  const url = new URL(calendarLink("annual", item, { today: "2026-12-12" }));
  assert.equal(url.hostname, "calendar.google.com");
  assert.equal(url.searchParams.get("action"), "TEMPLATE");
  assert.equal(url.searchParams.get("text"), "母：固定資産税");
  assert.equal(url.searchParams.get("dates"), "20261231/20270101");
  assert.equal(url.searchParams.get("details"), "（母のノートから追加）");
});

test("Googleカレンダーに追加：お薬はなくなる日、やることは期限の日", () => {
  const med = calendarEvent("meds", { name: "テスト薬", prescribedOn: "2026-12-01", days: 30 }, { today: "2026-12-12" });
  assert.equal(med.dates, "20261230/20261231");
  assert.equal(calendarEvent("meds", { name: "テスト薬" }, { today: "2026-12-12" }), null);
  const todo = calendarEvent("todos", { title: "書類を出す", due: "2026-12-25" }, { today: "2026-12-12" });
  assert.equal(todo.title, "母：書類を出す");
  assert.equal(todo.dates, "20261225/20261226");
  assert.equal(calendarLink("todos", { title: "期限なし", due: "" }, { today: "2026-12-12" }), null);
});

test("Googleカレンダーから取り込んだ予定は見分けられる", () => {
  assert.equal(fromCalendar({ id: "cal_abc" }), true);
  assert.equal(fromCalendar({ id: "vis1", note: "再診です。（Googleカレンダー「Home」より）" }), true);
  assert.equal(fromCalendar({ id: "vis1", note: "再診です。" }), false);
});

test("Googleカレンダーから取り込む：「母：」の予定だけを、通院とやることに分けて入れる", async () => {
  const { mergeCalendar, eventToItem, findHospital, isScriptUrl } = await import("../src/lib/gcalImport.js");
  const hospitals = [
    { id: "h1", name: "テストクリニック" },
    { id: "h2", name: "さくら眼科" },
  ];
  const base = { ...emptyData(), hospitals, visits: [], todos: [] };
  const today = "2026-12-12";
  const events = [
    { id: "aaa@google.com", title: "母：通院 テストクリニック 再診", allDay: false, start: "2027-01-20T10:00", description: "保険証を持っていく<br>お薬手帳も" },
    { id: "bbb@google.com", title: "母:さくら 目の検査", allDay: true, start: "2027-02-03" },
    { id: "ccc@google.com", title: "母：保険料を払う", allDay: true, start: "2026-12-25", description: "" },
    { id: "ddd@google.com", title: "本人の歯医者", allDay: false, start: "2026-12-20T15:00" },
    { id: "eee@google.com", title: "母：通院（テストクリニック）", allDay: true, start: "2027-03-01", description: "（母のノートから追加）" },
    { id: "rrr@google.com", recurring: true, title: "母：ゴミの日の確認", allDay: true, start: "2026-12-15" },
  ];
  const r = mergeCalendar(base, events, today);
  assert.equal(r.added.length, 4);
  const v1 = r.data.visits.find((v) => v.id === "cal_aaa");
  assert.equal(v1.hospitalId, "h1");
  assert.equal(v1.time, "10:00");
  assert.equal(v1.title, "再診");
  assert.equal(v1.status, "予定");
  assert.match(v1.note, /保険証を持っていく\nお薬手帳も/);
  assert.match(v1.note, /Googleカレンダー/);
  assert.equal(r.data.visits.find((v) => v.id === "cal_bbb").hospitalId, "h2");
  const t = r.data.todos.find((x) => x.id === "cal_ccc");
  assert.equal(t.title, "保険料を払う");
  assert.equal(t.due, "2026-12-25");
  assert.ok(r.data.todos.find((x) => x.id === "cal_rrr_20261215"));
  assert.equal(r.data.visits.some((v) => v.id === "cal_eee"), false);
  assert.equal(eventToItem(events[3], hospitals, today), null);

  // もう一度取り込んでも増えず、カレンダーで日時を変えたら直る（メモと済みはそのまま）
  const again = mergeCalendar(r.data, events, today);
  assert.equal(again.added.length + again.updated.length, 0);
  const edited = { ...r.data, todos: r.data.todos.map((x) => (x.id === "cal_ccc" ? { ...x, done: true, note: "払った" } : x)) };
  const moved = mergeCalendar(edited, [{ ...events[0], start: "2027-01-21T09:30" }, { ...events[2], start: "2026-12-26" }], today);
  assert.equal(moved.updated.length, 2);
  const v2 = moved.data.visits.find((v) => v.id === "cal_aaa");
  assert.equal(v2.date, "2027-01-21");
  assert.equal(v2.time, "09:30");
  const t2 = moved.data.todos.find((x) => x.id === "cal_ccc");
  assert.equal(t2.due, "2026-12-26");
  assert.equal(t2.done, true);
  assert.equal(t2.note, "払った");

  // 同じ日に同じ病院の通院がすでにあれば足さない
  const withVisit = { ...base, visits: [{ id: "vis1", date: "2027-01-20", hospitalId: "h1", status: "予定", title: "再診" }] };
  assert.equal(mergeCalendar(withVisit, [events[0]], today).added.length, 0);

  assert.equal(findHospital("よざ 定期", [{ id: "x", name: "よざクリニック" }]).id, "x");
  const short = eventToItem({ id: "s1", title: "母：よざ 定期", allDay: true, start: "2027-01-05" }, [{ id: "x", name: "よざクリニック" }], today);
  assert.equal(short.item.title, "定期");
  assert.equal(isScriptUrl("https://script.google.com/macros/s/AKfy-abc_123/exec"), true);
  assert.equal(isScriptUrl("https://example.com/exec"), false);
});

test("写真：記録が使っている写真を集め、写真のファイルに書き出して読み戻せる", async () => {
  const { referencedPhotoIds, photosFile, parsePhotosFile } = await import("../src/lib/photos.js");
  const data = { ...emptyData(), visits: [{ id: "v1", date: "2027-01-01", photos: ["ph1", "ph2"] }], diary: [{ id: "d1", date: "2026-12-01", photos: ["ph2", "ph3"] }] };
  assert.deepEqual(referencedPhotoIds(data).sort(), ["ph1", "ph2", "ph3"]);
  const f = photosFile({ ph1: "data:image/jpeg;base64,AAAA" }, "2026-12-15", new Date("2026-12-15T00:00:00Z"));
  assert.equal(f.fileName, "haha-note-photos-2026-12-15.json");
  assert.deepEqual(parsePhotosFile(f.text), { ph1: "data:image/jpeg;base64,AAAA" });
  // データファイルや、画像でない中身は写真として読まない
  assert.equal(parsePhotosFile(backupFile(data, "2026-12-15").text), null);
  assert.deepEqual(parsePhotosFile(JSON.stringify({ app: "haha-note-photos", photos: { x: "javascript:alert(1)" } })), {});
  // データファイルの読み込みで、記録の写真の一覧は残る
  assert.deepEqual(parseBackup(backupFile(data, "2026-12-15").text).visits[0].photos, ["ph1", "ph2"]);
});

/**
 * 母のノート：Googleカレンダーの予定をアプリに渡す Apps Script です。
 *
 * カレンダー「Home」から、題名が「母：」で始まる予定だけを選び、
 * 60日前から1年先までの分を、アプリが読める形（JSON）で返します。
 * それ以外の予定（本人の予定など）は、アプリに渡しません。
 *
 * 使い方（くわしくは README の「Googleカレンダーからの取り込み」）
 * 1. script.google.com で新しいプロジェクトを作り、このファイルの中身を貼り付けて保存します。
 * 2. 「デプロイ」→「新しいデプロイ」で種類を「ウェブアプリ」にし、
 *    「次のユーザーとして実行」を「自分」、「アクセスできるユーザー」を「全員」にしてデプロイします。
 * 3. 出てきた「ウェブアプリのURL」を、アプリの設定の「Googleカレンダーから取り込む」に貼り付けます。
 *
 * URLを知っている人は「母：」の予定を読めるため、URLは家族以外に教えないでください。
 */
const CALENDAR_NAME = "Home";
const PREFIX = /^\s*母\s*[：:]/;

function doGet() {
  const cal = CalendarApp.getCalendarsByName(CALENDAR_NAME)[0];
  if (!cal) return json_({ app: "haha-note-calendar", error: "カレンダー「" + CALENDAR_NAME + "」が見つかりません。" });
  const day = 24 * 60 * 60 * 1000;
  const now = new Date();
  const events = cal
    .getEvents(new Date(now.getTime() - 60 * day), new Date(now.getTime() + 366 * day))
    .filter(function (ev) {
      return PREFIX.test(ev.getTitle());
    })
    .map(function (ev) {
      const allDay = ev.isAllDayEvent();
      return {
        id: ev.getId(),
        recurring: ev.isRecurringEvent(),
        title: ev.getTitle(),
        allDay: allDay,
        start: allDay ? fmt_(ev.getAllDayStartDate(), "yyyy-MM-dd") : fmt_(ev.getStartTime(), "yyyy-MM-dd'T'HH:mm"),
        location: ev.getLocation(),
        description: ev.getDescription(),
      };
    });
  return json_({ app: "haha-note-calendar", fetchedAt: new Date().toISOString(), events: events });
}

function fmt_(d, pattern) {
  return Utilities.formatDate(d, "Asia/Tokyo", pattern);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

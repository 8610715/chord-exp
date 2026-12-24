/**
 * 和音学習 本実験・事前アンケート用 受信スクリプト（Google Apps Script）
 *
 * 使い方
 * 1. Google ドライブで新しい Apps Script プロジェクトを作り、このファイルの中身を貼る
 * 2. 保存先を決める
 *    ・決まったフォルダに保存する場合：そのフォルダを Google ドライブで開き、
 *      アドレスの …/folders/ の後ろの文字列を FOLDER_ID に貼る（共有ドライブのフォルダでもよい）
 *    ・FOLDER_ID が空のときは、マイドライブに FOLDER_NAME のフォルダが自動で作られる
 * 3. 「デプロイ」→「新しいデプロイ」→ 種類「ウェブアプリ」
 *    次のユーザーとして実行：自分 ／ アクセスできるユーザー：全員
 * 4. 表示されたウェブアプリURL（.../exec）を config.js の GAS_URL_DEFAULT に貼る
 *
 * 受け取る形式（POST の本文が JSON）
 *   { group: 1, filename: "g1_chord_main_ID_day1.csv", header: "participant,...", csv: "1行目\n2行目..." }
 *   同じファイル名がすでにあれば末尾に追記し、なければ見出し行つきで新しく作る（UTF-8 BOM付き）
 *   header がない場合（アンケート）は csv をそのまま新しいファイルとして保存する
 */
const FOLDER_ID = '';              // 例：'1AbCdEfGhIjKlMnOpQrStUvWxYz'
const FOLDER_NAME = 'chord_main_data';
// 群ごとのサブフォルダ（保存先フォルダの中に自動で作られる）
const GROUP_FOLDERS = {
  '1': '群1_音あり_機能対応',
  '2': '群2_音あり_無作為',
  '3': '群3_音なし_機能対応',
  '4': '群4_音なし_無作為'
};
const UNKNOWN_FOLDER = '群不明';

function doGet(e) {
  return ContentService.createTextOutput('ok');
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents);
    const folder = getGroupFolder_(getFolder_(), body.group);
    const name = String(body.filename || ('upload_' + Date.now() + '.csv')).replace(/[\\/:*?"<>|]/g, '_');
    const files = folder.getFilesByName(name);
    if (files.hasNext() && body.header) {
      const f = files.next();
      const prev = f.getBlob().getDataAsString('UTF-8');
      f.setContent(prev.replace(/\n?$/, '\n') + body.csv);
    } else {
      const text = body.header ? '﻿' + body.header + '\n' + body.csv : String(body.csv || '');
      folder.createFile(name, text, MimeType.CSV);
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function getFolder_() {
  if (FOLDER_ID) return DriveApp.getFolderById(FOLDER_ID);
  const it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}

function getGroupFolder_(base, group) {
  const name = GROUP_FOLDERS[String(group || '')] || UNKNOWN_FOLDER;
  const it = base.getFoldersByName(name);
  return it.hasNext() ? it.next() : base.createFolder(name);
}

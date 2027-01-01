# 檸檬的英語魔法冒險島｜專案紀錄

Cambridge A1 Movers 練習遊戲（iPad Safari／主畫面 App）。考試日 2027/1/16，目標聽、讀寫、說各 5 面盾牌。
網址：https://petryhuang-gif.github.io/lemon-island/

> 這個 repo 是公開的。孩子的學習紀錄、成績、備份碼不要放進來。

## 檔案
| 路徑 | 說明 |
|---|---|
| `index.html` | 整個遊戲（單一 HTML，IIFE），紀錄存在瀏覽器 localStorage `lemon-island-ch1-v1` |
| `img/` | GPT 生成的圖：場景、角色、衣服（o_*.webp，已去背）、首頁背景（bg_*.jpg） |
| `tools/check.js` + `wordlist.json` | 用字檢查：`node tools/check.js index.html tools/wordlist.json`，必須 0 處超出 Movers |
| `tools/t41.js` | 全關卡自動過關測試（Playwright）：`node tools/t41.js`，必須 fails 0、errors [] |
| `tools/t40.js` / `t42.js` / `t43.js` | 每日任務流程、衣櫥／圖鑑解鎖、週末小測驗測試 |
| `tools/movers_vocab.txt` | 認單字題庫來源（336 字，`!` 開頭＝拼字優先 156 字） |
| `questions.html` | 給老師的「題目總覽」（全部題目＋答案＋單字表），內容用家長密碼加密，遊戲裡沒有連結。**改了題目一定要重跑** `node tools/build-questions.js <密碼>` 再上傳 |
| `tools/build-questions.js` / `tq.js` / `t44.js` | 產生題目總覽／總覽頁測試／家長區密碼測試（密碼當參數傳，不寫進 repo） |
| `notes/Movers單字表_抽查用.csv` | 給家長抽查中文意思的單字表 |
| `aliang/index.html` | 阿兩的單字火箭（Onyx 班 Quizlet Week 9–20 單字，聽音找圖／翻牌配對／打怪獸／補字母）。圖片直接連 Quizlet，星星存 localStorage `aliang-rocket-v1`。首頁有「本週小考」週次（家長每週改）＋星期（自動對今天）→「今天的小考」只出該週該天的字（每日分組依單字本照片，存在資料第 4 欄 days），期末特訓（Phonics 聽音辨字／Phonics 拼字（CVC）／Science／句型／故事各 8 題；Phonics 依 Phonics 1 Unit 1–10選擇題，題庫在 aliang 內 exam 區塊）、點數與獎勵商店（S.pts、家長 PIN 預設 0000 可在商店改、S.log 兌換紀錄；夥伴收服系統（原創 12 隻，MONS 在 aliang 內；S.dex 收服次數、3 次進化、S.buddy 出戰夥伴、每天最多收服 5 次；圖片 aliang/mon/NN.png 與 NNe.png，缺圖用表情符號；家長專區可「匯入自訂夥伴圖片」ZIP/PNG，只存在該裝置 IndexedDB aliang-mon，優先於 mon/，不上傳；家長專區「備份／還原進度」匯出 aliang-backup-YYYYMMDD.json（整個 S），還原前會預覽再確認；家長專區「夥伴名字」可本機改名/屬性/介紹，存 S.names，NM(id) 合併；2026-12-23 第一階段：點數改為每日主要任務 +10（小考/總複習/特訓擇一，S.pd）、額外弱項複習 +2、首次 3 星 +2（S.f3），取消重玩給點與加倍；S.ab[字]{L,M,S} 記錄 [時間, i/h/x]（聽/認/拼，最多 20 筆）；聽音、打魔王答錯也計入 S.wr；Science/Grammar/Reading 標示一般練習題；移除晚睡獎品）；首頁最下方「家長專區」（PIN）：點數加減、近 7 天練習、練習明細 S.hist、常錯字、兌換紀錄、改密碼；每關得星數＝點數，小考／總複習／特訓每天前兩次加倍）、期末總複習（Week 9–16，依單字本「Week 18 Final Exam」；補字母，常錯先出） |
| `school/index.html` | 檸檬的學校單字小考練習（Pelican 班 Quizlet Week 9–20，拼整個字）。今天的小考（週次＋星期，依檸檬單字本每日分組，資料第 7 欄 days；先複習再全拼）／期末總複習 W9–16（單字本 W18 Final Exam）／單字卡；紀錄 `lemon-school-v1`；能量直接加進冒險島 state（同一天最多 ⚡6）。冒險島首頁有入口卡（`schoolBanner`），並在 pageshow 從 bfcache 回來時重新載入避免蓋掉能量 |

## 遊戲結構
- 6 章：1 入門、2 讀寫、3 聽力、4 口說、5 模擬考（exam 模式）、6 考前特訓營（15 關新題，`drill:true`，2026-12-15 起自動 exam 模式）。
- 每關兩組題目（`sets`），重玩輪替。
- **每日任務**：魔法訓練＋3 關（1 弱點＝retry 優先，其次 fields/colour 題型；2 一般＝未完成依序→retry→最久沒玩）。做完鎖住，家長區可多開 1 關。`state.daily`。
- **防背答案**：提示最多 2 層；錯 3 次顯示答案→`retry:true`、0 能量，隔天換組。再挑戰自己做對＝完整能量。
- **聽力**：每段限聽 2 次（`examPlay`）。
- **口說**：目前「說完按完成」，不評分、不給能量。
- **魔法訓練**：聽字母（1–2）→ 認單字（12 新字＋最多 8 複習，間隔重複）→ 拼字 6（最多 3 複習＋新字，老師週優先）→ 聽名字 1 → 一題考試題型輪替（讀短文寫答案、看說明寫單字、聽位置選圖、聽對話填資訊、看圖寫句子）。
- **能量**：新關卡不用提示 5／用提示 3；重玩 1；看答案 0；訓練約 12–16。
- **獎勵商店**：14 項，附說明（`DEFAULT_REWARDS`，`state.rw3` 一次性遷移）。
- **衣櫥**：章節解鎖 lav/sky；訓練 10 天 starry；拼熟 50 字 gold；圖鑑 100/200/336 字 book/rainbow/queen；首頁背景：完成任務 7/14/21 天 sweets/park/sea。
- **單字圖鑑**：認單字答對一次即收集。
- **週末小測驗**：每週六、日首頁出現一次（`mockBanner`），約 10 分鐘、無提示、一次作答：聽力（位置選圖 3＋對話填資訊＋名字拼法）、拼字（聽寫 4 個 Movers 優先字）、讀寫（看說明 3＋短文 3＋看圖 2）。結果存 `state.mocks`（含錯題），首次 ⚡10、同週加考 0。家長區有走勢圖與錯題，別台裝置報表也看得到。測試：`tools/t43.js`。
- **老師週進度同步**：`TSCHED`（11/27–1/15，每週主題＋字母段），認單字與拼字的新字優先出本週字。
- **存檔健檢**：`save()` 記 `state.savedAt`；首頁底部顯示最後存檔時間；嵌在 iframe 或無法存檔時首頁出紅字警告；家長區「紀錄健檢」顯示打開方式（主畫面 App／Safari 分頁）。iPad 主畫面 App 與 Safari 分頁的 localStorage 是分開的兩份。`pageshow` 從 bfcache 回來時重讀紀錄（避免 school/ 加的能量被舊畫面蓋掉）。測試：`tools/t45.js`。
- **學校單字・期末文法特訓**（2026-12，12/31 文法考）：school/ 首頁「期末文法特訓」，題庫 `GR`（自編，依 Pathway 3 Unit 2 & 4 的句型：職業與工作地點、Wh- 疑問詞、do/does/is/are、usually vs now、be going to、Let’s／How about、in/on/at、天氣），每輪 10 題（每類 1 題＋正確率最低的 2 類各加 1 題，約 1/3 要自己打字），答錯可再試一次，答完顯示中文說明；統計存 `S.gr`；能量與學校單字共用每日上限 ⚡6。測試：`tools/t51.js`。
- **學校單字併入備份與遊玩時間**：`school/` 也記 `S.play[dayIdx]`（同樣 3 分鐘規則）。冒險島的備份碼／備份檔會多帶 `_school`（= localStorage `lemon-school-v1` 全部），還原時寫回學校單字的存檔；家長區遊玩時間分「冒險島／學校單字」兩欄。school/index.html 直接改（repo 裡沒有它的產生模板）。測試：`tools/t50.js`。
- **遊玩時間**：`state.play[dayIdx]`＝秒數；document 層 pointerdown/keydown 觸發 `playTick`，兩次操作間隔 <3 分鐘才累計，每 15 秒與切到背景時用 `savePlay()` 只把 play 欄位合併寫回（不覆蓋別頁存的資料），只留 60 天。家長區「每天遊玩時間」顯示最近 14 天，12/6 前有紀錄的日子標「有玩（當時還沒計時）」。測試：`tools/t49.js`。
- **老師進度補課**：新字（認單字、拼字）排序＝每 2 個本週老師字插 1 個「已過的週還沒學過」的字（`weekRank`/`byWeek`），認單字卡標「📗 補前面的進度」。拼字每天 6 個（最多 3 個複習＋新字）。測試：`tools/t48.js [備份json]`。
- **備份**：備份碼改為 `LI2:`＋gzip＋base64＋`:END`（約原本的 1/3 長度），缺尾巴會明確報「不完整」（舊的純 JSON 碼仍可還原）。另有「下載／分享備份檔」（iPad 走分享選單）與「從檔案還原」。家長區可手動調整魔法能量。LINE 單則訊息上限 1 萬字，純 JSON 備份碼曾因此被截斷。測試：`tools/t46.js <備份檔>`（路徑不要用中文）。
- **家長區密碼**：4 位數，`PIN_CHECK` 只存雜湊；同一組密碼解開 questions.html。回首頁就重新上鎖；`#test` 模式自動解鎖。「備份紀錄」按鈕不鎖。
- 注音輸入偵測：偵測到非英文字元時提示切換鍵盤，不算錯。
- 測試掛鉤：網址加 `#test` 會開 `window.__LI`。

## 已知決定
- 朗讀速度暫維持「稍慢」，約 12 月中再評估改回正常。
- 題目一律自寫，不放出版社教材內容。（例外：`aliang/`、`school/` 是老師 Quizlet 班級的單字＋家長翻的中文，圖片連 Quizlet 不存進 repo）
- 學校小考：每天考；考的是前一週教的字（例：教 Week 13 時考 Week 12）；期末考範圍 Week 9–20（阿兩的單字本：Week 17 Review Week、Week 18 Final Exam）。

## 待辦（依序）
3. 口說錄音、家長晚上聽並評分（IndexedDB）
4. 12/13（六）用官方 Sample Papers Vol.1 做一次完整紙本模考（家長已同意；先問老師課堂是否會用）
5. 特訓營第二批新題目（約 12 月中）
6. 12 月中評估朗讀速度改回正常

- 2026-12-24 V2.0 美術與預覽頁（v2/index 營地、map 探索地圖、region 區域、camp 營地佈置、dex 圖鑑＋特效；共用 core.js／style.css，V2 設定存 aliang-v2）：aliang/art/（camp_day/dusk/night.jpg、region_w9..w20.jpg、explore_map.jpg、decor_*.webp、badge_0-4/clear.webp、fx_*.webp；badge_1/4 原圖集跨格已重切，fx 邊緣羽化）。首頁預覽 aliang/v2/index.html：唯讀 localStorage aliang-rocket-v1 與 IndexedDB aliang-mon，依時段切背景，夥伴/裝飾/UI 分層；預覽設定存 aliang-v2-preview。現行遊戲 aliang/index.html 未改。

- 2026-12-24 V2.0 完整版（aliang/v2/，尚未取代 aliang/）：
  - 共用 localStorage aliang-rocket-v1（只新增欄位：mx 學習 EXP、mxd 已發熟練 EXP、gc 每日保證收服、xd 每日/首次 EXP 領取、fe 自由探索遭遇、task 今日任務、tm 使用秒數、auto 自主標記、exam 考試設定、cfg{day,min,voice,snd}、shop 自訂獎品、lastBk）；第一次寫入前另存 aliang-rocket-v1-before-v2。
  - 熟練度：S.ab 紀錄，已熟練＝末端連續獨立答對跨 2 個不同日期；複習間隔 1/3/7/14 天。
  - EXP＝(收服數−1)×25＋S.mx；每 25 升級、Lv.10 上限；Lv.5 或收服≥3 視為進化（不退化）。
  - 點數：每日主要任務 +10（S.pd.main，與舊版共用，一天一次）；額外特訓 +2；首次 3 星 +2（S.f3）。
  - play.html：task=1 每日任務 5 關、weak=1 夥伴特訓、mock=1 單字模擬考、w=&m=listen|memory|fill|spell|boss。
  - 考前特訓 Phonics/Science/Grammar/Reading 仍走舊版：../?exam=ph|phs|sci|gram|story（舊版已加 ?exam= 支援）。
  - 夥伴圖片匯入與改名仍在舊版家長專區。
  - 2026-12-24：週次預設依日期自動（11/23 那週=W12，每週+1，上限 W16，家長可改手動 S.cfg.wkAuto=false）；期末複習期間（S.exam.vocab.date 或預設 12/28–12/31 前 7 天起）每日任務改為 W9–W16 挑 10 個最需要練的字，加練 8 個；平常每日任務不足 6 個字補到期複習字。
  - 2026-12-24 修正「預設每天都玩」：期末模式依覆蓋進度出題（到期複習字最多 4 個＋未練過的字），題數＝剩餘未練字÷剩餘天數，限 10–12；期末加練可重複（獎勵仍一天一次），專挑未練過的字；平常模式納入本週前幾天漏練的字；家長專區顯示期末範圍已練 x/182。

## 2026-12-30
- v1 exam rounds: no repeats within a round; avoid last 40 questions per exam (localStorage aliang-recent).
- NOTE: game_template.html source was lost with the old container; aliang/index.html is now edited directly and is the source of truth for v1.
- 2026-12-30: V2 parent 扣點 with reasons (S.pen, S.penR, S.notice); kid sees notice once on V2 home; undo latest same-day.
- 2026-12-30: 檸檬 island (root index.html): 扣能量 panel in 家長區 (state.pen/penR/notice), kid notice on home, undo; added <meta charset>.
- 2027-01-01: 國語 exam (?exam=zh) in v1: 82 習寫字+10 認讀字 from 翰林1上第一冊 P.72-75; types 注音/看注音選字/部首/造詞/填字/標點/認讀; zh-TW TTS via say(t,"zh"). V2 challenge card added; removed 一般練習題 flags on sci/gram/story cards.
- 2027-01-01: 國語 added lesson texts L1-7 (ZTXT), 閱讀測驗, 課文填空, 照樣寫, 逗號/句號/問號.
- 2027-01-01: added 數學 (?exam=math, generated by unit incl. SVG clock) and 生活 (?exam=life, common-sense from TOC, flagged GEN).
- 2027-01-01: Chinese exams moved into V2 UI: v2/play.html?exam=zh|life|math using shared v2/exams.js (window.EXZ); v1 also loads exams.js. Rewards: stars S.bonus[d+exam-k], first 3★ +2, encounter per subject per day. English exams still v1.

## V3（aliang/v3/，2027-01-01 起）
- 獨立路徑，不動 V2；V2 的 aliang-rocket-v1 只在家長區「系統 → 從 V2 轉移」時唯讀。
- 存檔 localStorage `aliang-v3`；點數＝交易帳加總（event key 去重、扣到 0、撤銷用反向交易）；outbox 預留給 Supabase 同步。
- 檔案：data.js（夥伴表、獎品、行為模板）、store.js（ST）、curr.js（CURR 教材包＋JSON 匯入）、common.js、app.js（孩子端四分頁＋答題）、parent.js（家長區六分頁）。
- 每日 2 項任務（+5/項）、全部完成保底遇夥伴＋EXP20、加練 +2/天；遇夥伴每天上限 3 次（含保底）。
- 待辦：Supabase 同步（等 Project URL＋anon key）、英文 Reading/Science/Grammar/Phonics 題庫移進 V3。
- 雲端同步（2027-01-01）：aliang/v3/sync.js，Supabase 專案 qzwoqzhddxgwdbovdprv（新加坡），只用 publishable key；家長 Email 帳號登入 + saves 表 RLS（notes/supabase.sql）。整份存檔一列、rev 樂觀鎖、合併：交易/兌換/紀錄/熟練度依 ID 聯集、ek 去重，設定類依 cfgAt 取新。答題中不同步。
- 2027-01-01 依 GPT 審查修正：英文改從所有「使用中」單字包出題（JSON 可含 words）、國語概念改「能力＋單字」、精熟項目照間隔回來複習、同裝置兩分頁寫入前先合併（merge 移到 store.js）、匯入驗證加強、考試可設範圍、模擬考（寫完才公布）、加扣點項目可管理、撤銷兌換退回數量、一星不消耗相遇、多筆通知一起顯示、首頁「我的成長紀錄」＋四分類。
- 2027-01-01 第三輪（GPT 驗收）：存檔 schema 4（升級前自動另存 aliang-v3-bak-r3）。點數依時間重算（recalc，多裝置扣點不會負）；兌換狀態只前進、核准優先於不核准、庫存＝總數－已核准；每日任務逐項合併；夥伴改「基礎值＋捕捉/經驗事件 cev」；通知只有按「我知道了」才已讀、未讀不裁切；封存教材不進干擾選項；概念 ID 格式/concepts 清單驗證＋replaces 銜接熟練度；到期精熟每輪保留 2 成；已登入雲端時家長區改用雲端密碼（伺服器驗證）。Supabase 需再執行 notes/supabase-r3.sql（歷史版本＋rev 防呆）。驗收腳本結果 13/13 通過。
- 2027-01-01 夥伴：等級上限 10→20（Lv.5 進化、Lv.20＝養成），圖鑑加陪我中標籤、經驗條、再幾級進化/養成、養成數；陪伴夥伴養成時提醒換一隻；新增「❓ 怎麼玩」（夥伴／點數，可唸出，加扣點項目讀家長設定）。
- 2027-01-01 家長區新增「夥伴」分頁：換一般／進化圖（縮到 512px 存本機 IndexedDB，不上傳）、改名字與進化名、一句介紹；可新增夥伴（S.mons，id n01…，稀有度、開放／先不開放），只有開放的會遇到；名字與清單隨存檔同步。V2 的夥伴管理不再同步到 V3。

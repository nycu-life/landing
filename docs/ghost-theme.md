# Ghost 原生官網主題

這次轉換讓 **Ghost 直接產生官網 HTML**。`theme/` 是可上傳的原生 Handlebars
主題，由 Ghost 直接渲染首頁。Ghost 自帶的 Portal／搜尋可能嵌入公開 Content API key；
Admin 憑證只留在服務端，不放入主題。
`theme/site.js` 只加上捲動故事、產品切換和明暗模式；關閉 JavaScript 仍可閱讀內容。

## 網址和責任

| 網址                                         | 服務                                                                 |
| -------------------------------------------- | -------------------------------------------------------------------- |
| `/`、`/en/`                                  | Ghost 主題首頁                                                       |
| `/about/`、`/en/about/`                      | Ghost Page 和主題                                                    |
| `/devlog/`、`/devlog/<slug>/`                | Ghost 開發日誌集合                                                   |
| `/comics/`、`/comics/<slug>/`                | Ghost 漫畫集合                                                       |
| `/products/`、`/en/products/`                | 產品頁，讀首頁產品 Pages（`#theme-product-*`）                       |
| `/news/`                                     | 最新消息：未分類的 Ghost 文章；Instagram／Threads 網址顯示為官方嵌入 |
| `/en/devlog/…`、`/en/comics/…`、`/en/news/…` | 308 轉到中文原文；文章只寫中文                                       |
| `/<page-slug>/`                              | 一般 Ghost Page                                                      |
| `/ghost/`                                    | Ghost Admin，經 NYCU One gate                                        |
| `/cms/`、`/cms/ghost/`                       | 轉址到 `/ghost/`，沒有第二套部落格                                   |
| `/cms/content/images/…`                      | 舊圖片網址，相容轉送到 `/content/images/…`                           |
| `/wishpool/`、`/wishpool/admin/`             | 原 SvelteKit 互動介面與獨立 Go API                                   |
| `/healthz`                                   | Node 程序健康檢查，不依賴 Ghost                                      |

Node 的 `PUBLIC_SITE_ENGINE=ghost` 啟用公開頁面轉送，`GHOST_THEME_URL` 指向
Ghost 的叢集內 **origin，沒有 `/cms`**。轉送保留 Ghost 的 HTML、404、重新導向和
SEO；不轉送管理員身分標頭。Ingress 將 `/ghost/` 直接送到帶有 gate 的 Ghost。
Wish Pool 在 Ghost 故障時仍可使用；其 Svelte 導覽列保留程式內雙語文案。

## 編輯

原有 78 個 `site-*` 資料頁會轉換成一般富文字 Pages，既有內容不被覆寫。
`theme-zh-tw-*` 與 `theme-en-*` 是兩個語系：

- `hero`：供輔助閱讀的首頁標題與搜尋摘要；畫面保留原版扭蛋機，不額外疊上標語。扭蛋機插圖中的字是設計素材，修改插圖需要更新主題。
- `intro`：首頁 About 的標題與內文。
- `film`：使用 Ghost 的影片嵌入卡片。
- `wish`：許願池入口的標題與內文。
- `join`：招募標題和說明。加上內部標籤 `#recruiting` 才會顯示職缺中的報名連結；移除即關閉。
- `footer`：頁尾介紹、聯絡和社群連結。
- `about`：About 的頁面標題。既有內文完整保留，首次修復版型時以它拆出下列子頁；之後編輯子頁。
- `about-lede`：About 頁首介紹，支援段落與連結。
- `vision-1` 等：願景卡片，使用 `#theme-vision-zh-tw`（或 `en`）內部標籤；標題、內文、Feature image 分別對應卡片標題、說明與插圖。未設圖片時保留原版動畫圖形。
- `milestone-1` 等：里程碑，使用 `#theme-milestone-zh-tw`（或 `en`）；標題為事件、Excerpt 為日期、內文為說明。`#upcoming` 顯示尚未完成的空心節點。超過五筆時自動改成直式清單。

產品、FAQ 和職缺各是一個 Page，分別加上 `#theme-product-zh-tw`、
`#theme-faq-zh-tw`、`#theme-role-zh-tw`，英文將尾碼換成 `en`。
產品的標題、Excerpt、Feature image 分別是名稱、摘要和預設手機畫面，內文列表是特色，
一般連結是產品入口。內文圖片卡片會輪播於手機中；圖片說明填 `Light` 或 `Dark`
可分配明暗版本，未填說明的圖片視為明亮版。可使用箭頭、圓點、鍵盤及滑動切換產品；上下捲動經過產品章節時，每次手勢切換一項，越過最後一項便繼續捲動。
FAQ 的標題是問題，內文是答案。職缺的標題是職稱、Excerpt 是
短句，內文包含說明與報名連結。

集合依發布日期由早到晚排序，可在 Ghost 的文章設定調整日期。每個集合最多 100 筆，
適合首頁產品、FAQ 和職缺；大型文章集合使用原生分頁。內部標籤不會顯示在公開頁。
發布、下架和編輯會由 Ghost 直接更新，無須 build，也沒有原先 30 秒 API 快取。
首頁組件 Pages 的 canonical 指向首頁對應章節，因此不會重複列入 Ghost sitemap。

導覽選單在 Ghost Settings → Navigation 編輯：Primary 是中文，Secondary 是英文。
英文版只有首頁、About 與一般 Page；文章（開發日誌、漫畫、最新消息）只有中文。`--initialize-navigation` 的英文選單預設以「Dev log (中文)」「News (中文)」標示連到中文文章，編輯者可自行調整。
Ghost Design 的站名、圖示和字型設定生效；原生主題版型、插圖和動畫則在 `theme/`
與共用設計元件中維護。App 商店入口是主題固定連結。

若 Ghost 尚未設定站台圖示，主題安裝會上傳 NYCU LIFE 的 96×96 PNG 並設為 `icon`，
讓 `/favicon.ico` 和搜尋結果使用品牌圖示；既有自訂圖示會保留，原設定也納入回退備份。
尚未執行安裝時，主題會使用內建 SVG／96×96 PNG 作為 favicon。
圖示更新後，搜尋結果仍需等待搜尋引擎重新抓取。

開發日誌繼續使用 `#devlog`，漫畫使用 `#comics`。既有 slug 網址保留；一般 Page
改用 Ghost 原生 `/<slug>/`，原 `/pages/<slug>/` 會轉址。文章內所有 Ghost 卡片由
原生 `{{content}}` 呈現。英文一般 Page 可在 Page settings 選擇 `en` 自訂模板。
會員訂閱與付款不在此次轉換範圍。

## 建置和驗證

```sh
pnpm cms:theme-build
pnpm exec gscan -z dist/nycu-life.zip
pnpm cms:migrate-theme                   # 預覽，不寫入
node scripts/migrate-ghost-about.mjs      # 預覽 About 拆頁，不覆寫原內容
pnpm cms:theme-install                   # 預覽，不寫入
```

建置重用既有 Svelte 元件的 CSS 與 `static/` 設計素材，打包為 `dist/nycu-life.zip`。
CSS 或插圖變更需重新建置主題，內容發布則不需要。建置不連 CMS、不讀任何密鑰。

本機 Ghost 請先照 `docs/ghost.md` 初始化範例內容及 `site-*` Pages，接著以操作環境
提供 `GHOST_ADMIN_URL`、`GHOST_SITE_URL` 與 Admin 認證，執行：

```sh
pnpm cms:migrate-theme --apply
node scripts/migrate-ghost-about.mjs --apply
pnpm cms:theme-install --apply --initialize-navigation
GHOST_THEME_TEST_URL=http://localhost:2368 \
VISUAL_AUDIT_SCREENSHOTS=/tmp/ghost-theme-screens \
pnpm exec playwright test e2e/smoke.test.ts -g 'visual acceptance matrix'
```

同一個獨立測試站可執行 `GHOST_THEME_TEST_URL=… pnpm exec playwright test
e2e/ghost-theme.test.ts` 驗證無 JavaScript 閱讀、FAQ、手機選單與截圖明暗切換。
`scripts/test-ghost-theme.mjs` 會編輯並還原一筆 Page，只能對拋棄式環境執行。

安裝主題、路由和選單需要 Owner 或 Administrator 的 Ghost session。操作工具可讀
`GHOST_ADMIN_SESSION_FILE` 指定的 Playwright storage state，檔案權限必須為 `0600`。
一般內容轉換可使用現有的 Admin API integration。不要把這些值放入 Git、主題或映像。

## 正式切換順序

1. 原始碼 PR 合併並發布 `v0.0.23` 映像後，先合併「前置版本更新」GitOps PR：
   先執行資料庫／內容備份 Job，校驗完成後更新版本；相容 `/cms` 與 `/ghost`
   cookie 的 Wish API 先上線。
   Node engine 與 Ghost `/cms` base 保持原設定，確認 rollout 完成再繼續。
2. 備份 Ghost 資料庫、content volume 和目前映像版本。先執行內容轉換、主題安裝。
   工具會跳過既有 slug，並在 `.ghost-theme-backups/` 私下保存原主題 ZIP、路由與選單。
   `--initialize-navigation` 會明確替換兩組選單；省略即可保留管理員設定。
3. 完成上述備份和安裝後，才合併後續「原生主題切換」GitOps PR。
   它將 Ghost `url` 改成 `https://nycu.life`，probe 路徑改成
   `/ghost/api/admin/site/`；保留資料庫、PVC 和 SSO adapter。
4. 將 `/ghost/api/content/` 設為公開例外，其餘 `/ghost` 套用同一個 NYCU One gate。
   `/assets/`、`/public/`、`/content/`、`/favicon.ico` 和 sitemap XML（含子檔）
   直接路由至 Ghost，避免 SvelteKit 頁面規則加上尾斜線而 404。
   主題 CSS 的字型使用相對路徑，隨主題放在 `assets/` 內。
   舊 `/cms/ghost/api/content/`、`/cms/content/images/` 使用 StripPrefix `/cms`
   轉送至 Ghost，其他 `/cms` 交給 Node 轉址。
5. Node 設定 `PUBLIC_SITE_ENGINE=ghost`、`GHOST_THEME_URL=http://landing-ghost:2368`，
   `GHOST_URL`、`GHOST_PUBLIC_URL` 也移除 `/cms`。保留 rolling update
   `maxUnavailable: 0`，startup probe 檢查首頁，readiness/liveness 維持 `/healthz`。
6. 驗證匿名首頁、兩語系、文章、漫畫、sitemap、舊圖片、許願池與 NYCU One → 個人
   Ghost staff 登入。確認 `/ghost` 無法繞過 gate，Owner 和兩位 Admin 角色不變。
7. 正式確認後將舊 `site-*` Pages 下架。這些原資料頁先保留可供回退，不會自動刪除；
   在完成下架前，Ghost 原生 sitemap 仍可能包含它們，不能將遷移視為完成。

Ghost 使用單一 RWO volume，切換 `url` 需要一次 Recreate，不能承諾 CMS 零中斷。
原 Node 可在切換期間沿用最多 5 分鐘的舊內容；Wish API 不重啟且獨立可用。
若驗證失敗，先恢復原 Ghost url、probe、Ingress 和 Node engine/image，接著以備份的
主題備份恢復原主題與選單：

```sh
node scripts/restore-ghost-theme.mjs --backup=<private-backup-directory> --apply
node scripts/restore-ghost-pages.mjs --backup=<private-legacy-backup-directory> --apply
```

安裝中途失敗會自動嘗試回復。若回復也失敗，工具保留備份路徑供上述指令重試。
保留新 Pages 不影響舊系統。若已執行最後的舊頁下架，回退前須從 `legacy-*` 備份
恢復這些 Pages 的原發布狀態，否則舊版讀取不到內容。

此文件描述可執行的切換流程；程式碼合併或主題通過 gscan 都不代表正式環境已切換。

## v1.0.2 版型修復

安裝前先執行 `node scripts/migrate-ghost-about.mjs --apply`，只建立缺少的 About
子頁，保留來源 Page 與所有既有子頁。工具會先驗證兩語系的結構，再私下備份 Pages；
無法識別的編輯結構會停止，不會猜測後改寫。預覽不加 `--apply`。
主題安裝會檢查必要子頁；例行更新不要加 `--initialize-navigation`，以保留編輯者選單。

視覺檢查需與原 Svelte 版在相同語系、外觀、視窗及章節對照，再跑完整矩陣。
只通過 HTTP 或 DOM 幾何檢查，不能證明設計一致。Ghost 導覽文字、文章內容及自訂字型
以編輯者設定為準，不會為了比對畫面而覆寫。

首頁影片進入 About 的播放區間時自動播放，離開時暫停。瀏覽器未授予音訊播放權限時
先靜音播放，顯示「開啟聲音」按鈕；點擊或鍵盤操作頁面後嘗試開聲。播放器回報被
阻擋時回到靜音播放。YouTube 的手動暫停不會被啟動重試覆蓋。

## Svelte 與 Ghost 的導覽邊界

Ghost engine 下，許願池仍由 Svelte 提供，但連結必須載入完整文件，交回 Ghost 渲染。
版面根節點會設定 `data-sveltekit-reload`。已開著的舊分頁若請求 Ghost 頁面的 Svelte
資料，伺服器回傳不快取的 409，讓 Svelte 改用文件載入；不轉送 `__data.json` 至
Ghost，也不讓 Ghost 尾斜線轉址變成無限資料轉址。已累積 `__data.json/` 的錯誤網址
會移除內部資料路徑與查詢參數，回到原頁，其他查詢參數保留。

主題 1.0.4 將行動版「開發中」貼紙置中，並保留所有產品文案中最高的一份所需空間，
讓同一視窗切換四項產品時手機尺寸一致。未選中的文案仍不可見、不可互動。

## NYCU One 登入回呼

成員登入 NYCU One 後應直接進入自己對應的 Ghost staff 帳號。OIDC callback 的
重新導向必須回傳 `Referrer-Policy: no-referrer`，避免瀏覽器將 Authentik 登入頁的
外部 Referer 繼續帶到 Ghost，導致 Ghost 的 session 來源檢查拒絕登入。保留 Ghost
原有來源檢查，不需第二組 Ghost 密碼。驗證時需清除官網 cookie，並模擬從 IdP
頁面返回；只有既有 IdP session 的靜默重新導向無法涵蓋這個情境。

## 最新消息與 Instagram／Threads 貼文

`/news/` 列出沒有 `#devlog`、`#comics` 標籤的 Ghost 文章。要把 Instagram 或
Threads 貼文放上網站：

1. 在 Ghost 新增文章，標題寫給網站用（例如「11 月活動預告」）。
2. 內文只貼一行貼文網址，例如 `https://www.instagram.com/p/<代碼>/` 或
   `https://www.threads.com/@nycu.life/post/<代碼>`。Ghost 變成連結卡片或純連結都可以；
   也可以用 HTML 卡片貼上 Instagram／Threads「嵌入」產生的官方程式碼。
3. 發布。

佈景主題（`theme/site.js`）會把「只有一個貼文網址」的段落或連結卡片換成官方嵌入，
只在需要時載入 `instagram.com/embed.js` 或 `threads.com/embed.js`。在 `/news/` 列表中，
內文只有一則社群貼文的文章直接顯示嵌入，其餘文章維持一般卡片。文章內若同時有文字，
貼文網址單獨一行仍會在文章頁顯示為嵌入。不需要任何 Meta 權杖或伺服器設定；
貼文必須是公開帳號的公開貼文才能嵌入。

## 圖片與首屏（主題 1.1.0）

- `package.json` 定義 `image_sizes`（xs–xxl）。列表卡片、產品頁與首頁手機畫面改用
  `{{img_url … format="webp"}}` 的 srcset，Ghost 會即時縮圖並轉成 WebP；SVG 封面維持
  向量，避免 Ghost 在沒有中文字型的情況下轉成點陣圖。
- 產品截圖：首頁手機畫面只在顯示時才設定圖片來源，產品頁在深色外觀下於排版前移除
  明亮版來源，因此一次造訪只下載目前外觀的截圖。
- 首屏維持純插圖（#143）：扭蛋機上下都不顯示標語、按鈕或捲動提示，`theme-<locale>-hero`
  只供輔助閱讀與搜尋摘要。下載入口在頁首，寬度小於 375px 時在選單內。
- 動畫版各章固定在一個視窗高的舞台內。內容可能超出時，由該章自己捲動，捲到底再交回頁面：
  手機的招募章捲動整章，FAQ 捲動筆記本。不要對它們設定 `overscroll-behavior: contain`，
  否則滾輪與手指會卡在該章。
- FAQ 在所有尺寸都寫在設計師的筆記本原圖（`faq-notebook.svg`）上，只放大、不重畫；
  文字位置以圖中最上面那張紙為準，超出時在紙面內捲動。產品以手機下方的圓點、左右箭頭、
  滑動或捲動切換，上方不放選擇器。
- 減少動態效果（或沒有 JavaScript）時，首頁各章依序排開；產品內文的圖片卡只當作手機
  畫面的來源，不直接顯示。
- 空集合（最新消息、開發日誌、漫畫）、404 與 Ghost 無法連線時（Node 回傳的 503）使用
  同一張扭蛋機狀態卡；503 頁只使用 Node 自己提供的檔案，並保留前往許願池的入口。

## 閱讀動線（主題 1.2.0）

- 最新消息、開發日誌、漫畫共用一組分頁；漫畫只在已有集數時出現。
- 文章頁有返回所屬列表的連結；上一篇／下一篇只在同一個集合內移動，條件與
  `routes.yaml` 相同，調整集合條件時兩處要一起改。樣板的 `has` 只比對標籤名稱，
  因此集合標籤請沿用 `#devlog`、`#comics`（或 `devlog`、`comics`），不要改名。
- `/tag/<slug>/` 與 `/author/<slug>/` 使用自己的標題與說明，不再沿用開發日誌。
- 分頁文字由 `partials/pagination.hbs` 提供。404 與錯誤頁附英文說明，因為 Ghost 所有語系共用同一個錯誤模板。
- 頁首與頁尾的「下載 App」連到 `/install/`：手機直接轉到商店，電腦顯示 QR code
  （`static/install-qr.svg`，內容是 `https://nycu.life/install`）。

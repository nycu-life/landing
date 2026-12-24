# r3 blind review: Claude Opus 5.6 (effort high)

- Date: 2026-12-24
- Build: `b98c1e4`
- Reviewer: claude-proxy `claude-opus-5-6`, effort high, fresh thread, no other context
- Mapping (revealed after the review): A = before, B = reference, C = new

| Set       | Mean of 12 scores |
| --------- | ----------------: |
| before    |              6.21 |
| reference |              8.25 |
| new       |              8.38 |

Raw reviewer output, unedited apart from Markdown table formatting.

---

## 組 A

一句話總評：扭蛋機、貼紙卡片的品牌個性鮮明，多數頁面也完整。但許願池的 +1 失敗沒有回饋、次數上限露出英文系統訊息，深色 +1 按鈕疊字、手機 FAQ 被裁切，首頁導覽還同時標出三個目前位置，明顯拉低可信度。

| 項目       | 分數 | 證據（狀態 ID、尺寸、看到的事實）                                                                                                                                                                                                                                 |
| ---------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 資訊層級   | 6.5  | `motion-hero-zh` desktop：首屏只有扭蛋機、「debug your problems」與三個煩惱泡泡，沒有一句話說明這是校園 App，也沒有下載入口。`wish-dark-zh` desktop：兩行大標加橫式表單，願望列表約從 y=680 才開始。`products-dark-zh` desktop 的產品名、標語、按鈕則主次清楚。   |
| 字體排印   | 6.5  | `news-zh`、`devlog-zh` desktop：卡片標題字重偏細，與摘要拉不開。`home-join-zh` desktop：大標斷成「一起改造 NYCU 的／LIFE」，職缺說明字小又淡。`devlog-post-zh` desktop：中文引言用斜體。                                                                          |
| 色彩       | 6.5  | `wish-support-error-zh` desktop：語言切換是偏青的藍，許願池分頁是偏紫的藍，同一畫面兩種主藍。`wish-dark-zh` desktop：+1 按鈕是純黑底，與深藍卡片脫節。藍色識別與紅、綠語意色大致清楚。                                                                            |
| 間距與版面 | 6.5  | `home-faq-en` mobile：FAQ 第四題第二行「typhoon days update live?」被筆記本下緣切掉，紙張上下又留大片空白。`home-about-zh` desktop：關於與產品之間空白偏大。`products-dark-zh` desktop 的兩欄卡片對齊良好。                                                       |
| 一致性     | 6    | `comics-empty-zh`、`not-found-zh`、`products-dark-zh` desktop 用一般膠囊按鈕，`home-join-zh` desktop 用手繪雲朵按鈕。`wish-en` mobile 的「Drop a wish」是橢圓，中文版卻是雲朵形。許願表單外框在 desktop 淺色是手繪折線，深色是圓角雙線。                          |
| 資訊密度   | 7    | `wish-support-error-zh` desktop：三欄一屏可看到 8 個願望，效率不錯。`admin-pending-zh` mobile：每張卡的操作佔兩列，一屏只看得到約兩則。                                                                                                                           |
| 導覽       | 5.5  | `motion-hero-zh`、`home-join-zh` desktop：「產品、FAQ、加入我們」同時加底線。`menu-open-zh` mobile：同三項同時變藍，開啟後按鈕仍是三條線，沒有關閉圖示。`comics-zh` desktop：主導覽沒有漫畫，也沒有標示目前位置。`devlog-post-zh` desktop：文章頂端沒有返回列表。 |
| 狀態與回饋 | 5.5  | `wish-support-error-zh` 兩者：+1 失敗後畫面沒有任何錯誤說明。`wish-form-limited-zh` 兩者：中文頁顯示「you can post up to three wishes per hour」。`admin-error-zh` desktop：讀取失敗仍顯示「待審核 0」。`wish-error-zh` 有說明與重新載入。                        |
| 響應式     | 6.5  | `home-faq-en` mobile：固定高度的筆記本裁掉內容。`wish-form-limited-zh` mobile：分類與送出並排，表單緊湊好用。`admin-pending-zh` mobile：按鈕夠大但佔高。                                                                                                          |
| 文案       | 6    | `wish-form-limited-zh` 兩者：後端英文訊息外露。`home-about-zh`、`home-join-zh` desktop：中文頁小標寫「ABOUT US」「JOIN THE TEAM」。`ghost-down-zh` desktop：「網站內容服務沒有回應」偏系統口吻。產品標語活潑、有校園感。                                          |
| 無障礙     | 5.5  | `home-join-zh` desktop：職缺標題與內文是淺灰字配白底，對比明顯不足。`wish-dark-zh` desktop：+1 圖樣與文字重疊成「++1」。`wish-supported-zh` desktop：已 +1 只換成淺紫底，沒有勾選記號。表單錯誤有圖示加文字。                                                     |
| 動畫與轉場 | 6.5  | `motion-hero-zh` desktop 有「跳過動畫」與 1 / 5 章節數，`wish-loading-zh` desktop 有骨架卡。但首屏沒有往下捲的提示，選單開啟時圖示也不變。只能從靜態線索判斷，給保守分數。                                                                                        |

要保留的優點：

- 首頁扭蛋機把「看不完的公告信、消失的公車、選不上的通識課」做成膠囊，主題有趣，也貼近學生。
- 許願卡的膠帶、粗框與紫色位移陰影辨識度高，分類、時間、+1 的位置固定。
- 許願池桌面版三欄列表密度好，容易快速瀏覽。
- 產品頁以手機畫面、標語、三個重點、行動按鈕組成，四個產品容易比較。
- 動畫版首頁提供「跳過動畫」，尊重趕時間的訪客。

最重要的五個問題（由嚴重到輕微）：

1. [狀態與回饋] [`wish-support-error-zh`] [兩者] +1 失敗後，卡片與畫面都沒有錯誤訊息，看起來和沒按過一樣 —— 使用者會以為已計入或按鈕壞掉，而這是許願池的核心動作 —— 在該卡片的 +1 旁顯示失敗原因，並保留可再試的按鈕。
2. [文案] [`wish-form-limited-zh`] [兩者] 中文表單直接顯示英文系統訊息「you can post up to three wishes per hour」—— 語言不一致，也沒說內容是否保留、何時能再送 —— 改成在地化訊息，說明上限、內容已保留與下一步。
3. [無障礙] [`wish-dark-zh`] [desktop] 深色外觀下，每顆 +1 按鈕都是黑底，且文字與圖樣重疊成「++1」—— 最重要的互動按鈕看起來像壞掉 —— 只保留一份文字，改用深色主題的底色與框線。
4. [導覽] [`motion-hero-zh`、`home-join-zh`、`menu-open-zh`] [兩者] 首頁同時把「產品、FAQ、加入我們」標成目前位置 —— 標示失去定位功能，手機選單也一樣 —— 依捲動章節只標一項，首屏不標；選單開啟時換成關閉圖示。
5. [響應式] [`home-faq-en`] [mobile] FAQ 筆記本高度固定，第四題第二行被切掉，後面的題目也看不到 —— 英文使用者無法確認還有哪些問題 —— 讓紙張隨內容長高，不要用固定高度裁切。

## 組 B

一句話總評：參考組的資訊層級、字體與工具型介面都很成熟，密度與導覽尤其出色；弱點是深色頁的次要文字偏暗、部分手機首頁留白過多，截圖也缺少錯誤與表單狀態。

| 項目       | 分數 | 證據（狀態 ID、尺寸、看到的事實）                                                                                                                                                                  |
| ---------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 資訊層級   | 9    | `linear-home` desktop：一句標題、兩個按鈕、產品畫面依序出現，很快看懂用途。`canny-roadmap` desktop：看板、狀態欄、票數主次分明。`raycast-home` mobile：標題清楚，但首屏沒有下載按鈕。              |
| 字體排印   | 9    | `linear-changelog` desktop：日期、標題、小節、內文層次穩定，行長適中。`raycast-blog` desktop：卡片標題與摘要清楚，但日期的等寬小字偏小。                                                           |
| 色彩       | 8.5  | `linear-changelog` desktop 以黑白為主，只用少量橘點標示最新。`raycast-blog` desktop 以紅色集中品牌焦點。`canny-roadmap` desktop 用綠、藍、紫點區分狀態，並附文字。                                 |
| 間距與版面 | 8.5  | `linear-home` desktop 格線嚴謹。`canny-roadmap` desktop 三欄等寬。`raycast-home` mobile：公告卡上下各有大片空白，第一個產品畫面很晚才出現。                                                        |
| 一致性     | 8.5  | `linear-home` 與 `linear-changelog` desktop 共用頂列、按鈕與字體。`raycast-home` mobile 與 `raycast-blog` desktop 的導覽外框、卡片同一套。三個品牌各自一致，不互相比較。                           |
| 資訊密度   | 8.5  | `canny-roadmap` desktop：一屏看到 13 個項目與票數。`raycast-blog` desktop：三欄列出大量文章。`linear-home` mobile：客戶標誌前後留白偏大。                                                          |
| 導覽       | 8.5  | `linear-changelog` desktop：分類、搜尋與訂閱在同一列，目前分類變亮。`canny-roadmap` desktop：目前頁有底色。`canny-roadmap` mobile：在路線圖頁，導覽鈕卻寫「Feedback」。                            |
| 狀態與回饋 | 7    | `canny-roadmap` 兩者：狀態、數量、票數清楚，手機的上一欄鈕呈停用樣式。沒有載入、錯誤、空資料或表單截圖，只能給保守分數。                                                                           |
| 響應式     | 8    | `canny-roadmap` mobile：改成橫向滑動欄，並有左右鈕與邊緣淡出提示。`linear-home` mobile：產品畫面右側淡出，內容看不完整。`raycast-home` mobile：留白過長。                                          |
| 文案       | 9    | `linear-home` desktop「Where your teams plan, build, and review software」精準。`raycast-home` mobile「Your shortcut to everything.」短而好記。`linear-changelog` 每則更新都說明能做什麼並附連結。 |
| 無障礙     | 7    | `linear-home` desktop：黑底上的「POWERING MORE THAN 50,000 COMPANIES」與導覽文字偏暗偏小。`raycast-home` mobile：灰色副標對比偏弱。`canny-roadmap` desktop 對比良好，狀態不只靠顏色。              |
| 動畫與轉場 | 7.5  | `raycast-home` mobile：公告卡邊緣有流光、工具列有選取放大。`linear-home` desktop：浮動輸入框呈現操作情境。`canny-roadmap` mobile 有換欄線索。只有靜態畫面，給保守分數。                            |

要保留的優點：

- `linear-home` 首屏把定位、行動按鈕、產品畫面放在同一條閱讀線上。
- `linear-changelog` 用日期時間軸加固定閱讀寬度，長篇更新也好掃讀。
- `raycast-blog` 以一篇主打文章加分類與三欄卡片，兼顧焦點與數量。
- `canny-roadmap` 把票數與狀態放在固定位置，一眼就能比較。
- `canny-roadmap` 手機版用左右鈕與淡出邊緣提示還有其他欄位。

最重要的五個問題（由嚴重到輕微）：

1. [無障礙] [`linear-home`、`raycast-home`] [兩者] 黑底上的次要文字偏暗，部分字級又小 —— 強光下或低視力使用者難以閱讀 —— 提高次要文字亮度，小字再加大一級。
2. [間距與版面] [`raycast-home`] [mobile] 標題、公告卡與產品畫面之間留白過長 —— 手機要捲很久才看到產品內容 —— 縮短首屏間距，讓產品畫面提早露出。
3. [資訊層級] [`raycast-home`] [mobile] 首屏沒有下載或寄送連結的按鈕，只有公告卡 —— 手機訪客看完標題後沒有主要動作 —— 在副標下補一個適合手機的行動按鈕。
4. [響應式] [`linear-home`] [mobile] 產品畫面沿用桌面構圖，右側與下方淡出，介面小字難讀 —— 展示價值下降 —— 為手機準備聚焦單一功能的畫面。
5. [導覽] [`canny-roadmap`] [mobile] 內容是路線圖，頂部選單卻顯示「Feedback」—— 目前位置不明確 —— 讓選單顯示目前頁名，或在路線圖項目上標示選取。

## 組 C

一句話總評：完整保留扭蛋機與手繪貼紙語彙，並把定位說明、下載入口、許願表單、搜尋分類與錯誤回饋補齊，是一套一致又好用的校園產品網站；剩下的多是首屏行動、桌面空間與細節問題。

| 項目       | 分數 | 證據（狀態 ID、尺寸、看到的事實）                                                                                                                                                                                                    |
| ---------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 資訊層級   | 8.5  | `motion-hero-zh` 兩者：扭蛋機下方寫「把校園裡的麻煩一顆一顆解掉。」並說明是陽明交大學生做的校園 App。`news-zh` desktop：最新一篇放大為主打。但首屏內容區沒有主要按鈕，手機的下載入口收在選單裡。                                     |
| 字體排印   | 8.5  | `news-zh` desktop：卡片標題加粗，日期、標題、摘要層次清楚。`home-join-zh` desktop：大標斷在「一起改造／NYCU 的 LIFE」。`about-zh` desktop：里程碑「即將上線。」仍斷出單獨一行「線。」。                                              |
| 色彩       | 8.5  | `wish-zh`、`products-zh` desktop：主按鈕、連結、選取狀態統一為同一種藍。`wish-dark-zh` desktop：卡片、+1、表單在深色下完整成立。`wish-fulfilled-zh` mobile 用綠色加勾選表示已實現。                                                  |
| 間距與版面 | 8    | `products-zh` desktop 兩欄卡片整齊。`wish-zh` desktop：表單在左、列表在右，但表單以下約 600 px 的左欄全空。`news-zh` desktop：最後一列只有兩張卡，右側留缺口。                                                                       |
| 一致性     | 8.5  | `products-zh`、`comics-empty-zh`、`ghost-down-zh` desktop 與 `wish-zh` 都用同一種手繪雲朵主按鈕。小差異：`menu-open-zh` mobile 的「下載 App」是一般膠囊，`wish-loading-zh` desktop 的骨架卡沒有粗框與膠帶。                          |
| 資訊密度   | 8    | `admin-pending-zh` desktop：操作移到右側，三則待審一屏可見；mobile 的三顆按鈕也同列。`comics-zh` desktop 一列四集。`wish-zh` desktop 改為兩欄，一屏願望數比三欄少。                                                                  |
| 導覽       | 8.5  | `motion-products-zh`、`motion-faq-zh` desktop：只標目前章節並有手繪進度線。`news-zh` desktop：最新消息、開發日誌、漫畫有共用分頁。`devlog-post-zh` desktop 有返回列表，`article-end-zh` 有前後篇。`menu-open-zh` mobile 有關閉圖示。 |
| 狀態與回饋 | 9    | `wish-support-error-zh` desktop：失敗訊息就在該卡片 +1 下方。`wish-form-limited-zh` mobile：說明上限、內容已保留、晚點再送。`wish-form-sent-zh` mobile：顯示已送出、審核、公開三步。`admin-error-zh` desktop：數量顯示「–」而非 0。  |
| 響應式     | 8.5  | `home-faq-en` mobile：五題完整顯示，紙張隨內容長高。`wish-zh` mobile：表單先只留一句話與送出，開始填寫後才展開分類。`motion-products-zh` mobile：手機圖很高，輪播圓點壓在 App 底部選單上。                                           |
| 文案       | 8.5  | `wish-form-limited-zh` mobile「內容還留在這裡，晚一點再送出就好」親切又有用。`ghost-down-zh` desktop 不再提內部服務。`home-en` mobile：扭蛋機泡泡仍是中文「看不完的公告信」等，英文訪客看不懂笑點。                                  |
| 無障礙     | 8    | `home-join-zh` desktop：已截止職缺仍是深色字，可讀。`wish-supported-zh` desktop：已 +1 用實心底加勾選。`wish-form-error-zh` desktop 有圖示、紅框與字數。`motion-hero-zh` desktop：「1 / 5」仍是很淡的小字。                          |
| 動畫與轉場 | 8    | `motion-hero-zh` 兩者有「跳過動畫」與「往下滑」，`motion-faq-zh` desktop 有進度線，`menu-open-zh` mobile 有背景變暗與關閉圖示，`wish-loading-zh` desktop 有骨架。僅能依靜態線索判斷，給保守分數。                                    |

要保留的優點：

- 首屏在扭蛋機下補上標語與一行說明，趣味與定位兼顧。
- 許願流程完整：字數提示、欄位旁錯誤、保留內容、送出後三步進度與「再許一個」。
- 許願池加入搜尋、分類與排序，手機仍維持簡潔表單。
- 全站主按鈕統一成手繪雲朵形，產品、漫畫、錯誤頁與許願池像同一個產品。
- 內容頁共用「最新消息、開發日誌、漫畫」分頁，文章有返回與前後篇，不會走進死路。
- 手機 FAQ 筆記本隨內容長高，保留插畫又不裁切文字。

最重要的五個問題（由嚴重到輕微）：

1. [資訊層級] [`motion-hero-zh`、`home-zh`] [兩者] 首屏內容區只有標語與「往下滑」，沒有主要按鈕；手機頂列也只有許願池，「下載 App」要打開選單才看得到 —— 多數訪客用手機，最重要的轉換動作被藏起來 —— 在標語下加「下載 App」主按鈕，旁邊放「看產品」次要連結。
2. [間距與版面] [`wish-zh`、`wish-dark-zh`] [desktop] 左欄表單結束後整欄留空，願望列表擠在右側兩欄 —— 1440 寬螢幕的空間沒用滿，一屏願望數也變少 —— 若表單尚未固定跟隨就讓它跟著捲動，或在下方放審核流程、已實現成果。
3. [文案] [`home-en`] [mobile] 英文首頁的扭蛋機泡泡與膠囊文字仍是中文 —— 首屏笑點正是產品要解決的問題，英文使用者會錯過 —— 提供英文版泡泡，例如 Endless notices、Missing buses。
4. [響應式] [`motion-products-zh`、`home-products-zh`] [兩者] 輪播圓點的白底膠囊壓在示意手機的底部選單上，遮住圖示與文字 —— 控制項與 App 畫面混在一起，容易誤認也顯得擁擠 —— 把圓點移到手機外側，並在旁邊標出產品名稱。
5. [資訊密度] [`home-join-zh`、`motion-join-zh`] [兩者] 招募已截止，仍以六張完整職缺卡佔滿一章，手機還要橫向滑動 —— 讀完才發現不能申請，真正有用的「最新消息」連結反而較弱 —— 截止期間收合成職務摘要，把通知連結升為主要動作。

```json
{
	"A": {
		"scores": {
			"資訊層級": 6.5,
			"字體排印": 6.5,
			"色彩": 6.5,
			"間距與版面": 6.5,
			"一致性": 6,
			"資訊密度": 7,
			"導覽": 5.5,
			"狀態與回饋": 5.5,
			"響應式": 6.5,
			"文案": 6,
			"無障礙": 5.5,
			"動畫與轉場": 6.5
		},
		"issues": [
			"[狀態與回饋] wish-support-error-zh（兩者）：+1 失敗後沒有任何錯誤訊息，應在該卡片旁說明並可再試",
			"[文案] wish-form-limited-zh（兩者）：中文表單露出英文系統訊息，應在地化並說明內容已保留與下一步",
			"[無障礙] wish-dark-zh（desktop）：深色 +1 按鈕為黑底且文字重疊成「++1」，應只保留一份文字並套用深色主題色",
			"[導覽] motion-hero-zh、home-join-zh、menu-open-zh（兩者）：首頁同時標示三個目前位置，選單開啟時也沒有關閉圖示",
			"[響應式] home-faq-en（mobile）：FAQ 筆記本高度固定，第四題被裁切且後續題目看不到，應隨內容長高"
		]
	},
	"B": {
		"scores": {
			"資訊層級": 9,
			"字體排印": 9,
			"色彩": 8.5,
			"間距與版面": 8.5,
			"一致性": 8.5,
			"資訊密度": 8.5,
			"導覽": 8.5,
			"狀態與回饋": 7,
			"響應式": 8,
			"文案": 9,
			"無障礙": 7,
			"動畫與轉場": 7.5
		},
		"issues": [
			"[無障礙] linear-home、raycast-home（兩者）：黑底上的次要文字偏暗、部分字級過小，應提高亮度與字級",
			"[間距與版面] raycast-home（mobile）：首屏與產品畫面之間留白過長，應讓產品提早露出",
			"[資訊層級] raycast-home（mobile）：首屏沒有主要行動按鈕，應補上適合手機的動作",
			"[響應式] linear-home（mobile）：產品畫面沿用桌面構圖而淡出、難讀，應改用手機專用畫面",
			"[導覽] canny-roadmap（mobile）：路線圖頁的選單卻顯示 Feedback，應標示目前頁名"
		]
	},
	"C": {
		"scores": {
			"資訊層級": 8.5,
			"字體排印": 8.5,
			"色彩": 8.5,
			"間距與版面": 8,
			"一致性": 8.5,
			"資訊密度": 8,
			"導覽": 8.5,
			"狀態與回饋": 9,
			"響應式": 8.5,
			"文案": 8.5,
			"無障礙": 8,
			"動畫與轉場": 8
		},
		"issues": [
			"[資訊層級] motion-hero-zh、home-zh（兩者）：首屏內容區沒有主要按鈕，手機的下載 App 藏在選單裡，應在標語下加下載按鈕",
			"[間距與版面] wish-zh、wish-dark-zh（desktop）：表單下方左欄整片留空，列表擠在右側，應讓表單跟隨捲動或補上有用內容",
			"[文案] home-en（mobile）：英文首頁的扭蛋機泡泡仍是中文，應提供英文版",
			"[響應式] motion-products-zh、home-products-zh（兩者）：輪播圓點壓在示意手機的底部選單上，應移到手機外側並標出產品名",
			"[資訊密度] home-join-zh、motion-join-zh（兩者）：招募已截止仍展示六張完整職缺卡，應收合成摘要並突顯最新消息連結"
		]
	}
}
```

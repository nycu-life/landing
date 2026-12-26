# r2 blind review: Claude Opus 5.6 (effort high)

- Date: 2026-12-24
- Build: `34110e3`
- Reviewer: claude-proxy `claude-opus-5-6`, effort high, fresh thread, no other context
- Mapping (revealed after the review): A = reference, B = new, C = before

| Set       | Mean of 12 scores |
| --------- | ----------------: |
| reference |              8.29 |
| new       |              8.21 |
| before    |              6.17 |

Raw reviewer output, unedited apart from Markdown table formatting.

---

## 組 A

一句話總評：三個成熟產品的參考頁，層級、字體與密度都很精準。可見的弱點是深色頁的次要文字偏暗、行動版首頁留白過長，而且幾乎沒有錯誤、空資料或表單狀態可以評。

| 項目       | 分數 | 證據（狀態 ID、尺寸、看到的事實）                                                                                                                                                              |
| ---------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 資訊層級   | 9    | raycast-home desktop：大標、一句說明、唯一的主按鈕「Download for Mac」依序排列。linear-home desktop：標題下直接接「Get started」與產品畫面。canny-roadmap desktop：Boards 與三欄狀態一眼可辨。 |
| 字體排印   | 9    | linear-changelog desktop：日期欄與正文欄分開，內文行長適中、行高寬鬆。raycast-blog desktop：標題、摘要、等寬日期三級清楚。小扣分：linear-changelog mobile 的連結箭頭「→」單獨掉到下一行。      |
| 色彩       | 8.5  | raycast 兩頁以紅色光暈作唯一重點色。canny-roadmap 用綠、藍、紫圓點加文字區分狀態。Linear 的深色介面克制而統一，但重點色很少。                                                                  |
| 間距與版面 | 8.5  | raycast-blog desktop：精選文章加三欄卡片，對齊嚴謹。raycast-home desktop：公告卡到下一段標語之間約有 300 px 空白。linear-home mobile：產品圖與客戶標誌間也有大段空白。                         |
| 一致性     | 8.5  | 同品牌的首頁與內頁共用導覽列、按鈕與卡片（linear-home 與 linear-changelog、raycast-home 與 raycast-blog，desktop）。本組由三個品牌組成，只能各自評估。                                         |
| 資訊密度   | 8.5  | canny-roadmap desktop：一屏看到 13 則需求與票數。raycast-blog desktop：一頁超過 10 篇文章。兩個首頁首屏的內容較少。                                                                            |
| 導覽       | 8.5  | canny-roadmap desktop：目前頁「Roadmap」有底色，搜尋框標出 ⌘K。linear-changelog desktop：「Changelog」分類高亮。mobile 的分類列在右緣漸淡，提示可以橫捲。                                      |
| 狀態與回饋 | 7    | 只看得到選取狀態、票數，以及 canny-roadmap mobile 停用的左箭頭。沒有載入、錯誤、空資料或表單畫面，因此給保守分數。                                                                             |
| 響應式     | 8.5  | canny-roadmap mobile：看板改為橫向分欄並附左右箭頭。raycast-blog mobile：精選卡改為上圖下文。linear-home mobile：產品圖右側淡出，圖內文字很小。                                                |
| 文案       | 9    | raycast-home：「Your shortcut to everything.」短而明確。linear-home：「Where your teams plan, build, and review software」直接說明用途。                                                       |
| 無障礙     | 7    | linear-home desktop 的灰色導覽字、raycast-home 的「One interface, everything you need.」在近黑底上偏暗。canny-roadmap 的「Feature Requests」灰字偏小。狀態同時有文字，不只靠顏色。             |
| 動畫與轉場 | 7.5  | raycast-home 的公告卡上緣有進度光條，linear-home 有輸入游標與疊層面板，可推知有動態。截圖沒有前後狀態，因此保守給分。                                                                          |

要保留的優點：

- canny-roadmap 的投票數、標題、分類排成固定結構，掃讀很快。
- raycast-blog 以一張精選卡帶出規律的文章格線。
- linear-changelog 桌面版的日期時間軸與正文分欄，長文容易定位。
- 每頁只有一個最強的行動按鈕，主次不混淆。

最重要的五個問題（由嚴重到輕微）：

1. [無障礙] [linear-home、raycast-home] [兩者] 深色底上的次要文字與導覽字偏暗 —— 低視力或戶外使用者難以閱讀 —— 提高次要文字亮度，保留層級差但守住對比下限。
2. [間距與版面] [raycast-home] [兩者] 首屏公告卡到下一段之間空白很長 —— 使用者可能以為頁面已結束 —— 縮短間距，或讓產品畫面在首屏露出一角。
3. [響應式] [linear-home] [mobile] 產品介面圖縮小後，圖內文字幾乎讀不到，右側又被淡出 —— 手機訪客看不出功能重點 —— 改用手機專用的局部放大圖。
4. [響應式] [canny-roadmap] [mobile] 看板一次只完整顯示一欄，「Planned」只露出一小段 —— 不易比較各狀態 —— 加上可直接切換狀態的分頁標籤。
5. [字體排印] [linear-changelog] [mobile] 連結「Watch the Orbit keynote…」的箭頭單獨換行 —— 細節顯得鬆散 —— 讓箭頭與最後一個字不換行相連。

## 組 B

一句話總評：品牌語彙完整，許願池從填寫、審核到公開的流程交代得很清楚；但英文手機首屏被切掉，深色產品頁的主按鈕也幾乎看不清，兩個明顯破口應優先修。

| 項目       | 分數 | 證據（狀態 ID、尺寸、看到的事實）                                                                                                                                                                                          |
| ---------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 資訊層級   | 8.5  | home-zh desktop：扭蛋機下方有「把校園裡的麻煩一顆一顆解掉。」與「等校車、選課、找活動、查地圖」，能看懂用途。頁首固定有「下載 App」。首屏內容區本身沒有行動按鈕。                                                          |
| 字體排印   | 8    | news-zh desktop：精選標題、卡片標題、摘要、日期層級分明，標題字重足夠。devlog-post-nocover-zh desktop：標題斷成「對／比、焦點」，把詞拆開。motion-join-zh desktop：「痛／點！」「夥／伴）」也有孤字。                      |
| 色彩       | 8    | wish-form-limited-zh 紅底錯誤、wish-form-sent-zh 綠框成功，語意清楚，品牌藍一致。products-dark-zh（兩者）：飽和藍按鈕上的「前往使用」是近黑字，深色配色在此失守。                                                          |
| 間距與版面 | 8    | wish-zh desktop：左側表單、右側雙欄看板，善用寬度。products-zh desktop：四項產品排成 2×2。home-en mobile：扭蛋機偏右並被右緣切掉。                                                                                         |
| 一致性     | 8.5  | 手寫感主按鈕出現在 about-milestones-zh、news-empty-zh、products-zh、not-found-zh、wish-zh（desktop）。小差異：ghost-down-zh 用一般膠囊按鈕，頁首寬度也不同。                                                               |
| 資訊密度   | 8.5  | devlog-zh mobile：首篇大卡之後改為左圖右文，一張截圖可看到六篇以上。wish-zh desktop：表單與願望同屏。admin-published-zh desktop：每則一列，內容與動作並排。                                                                |
| 導覽       | 8.5  | news-zh、devlog-zh desktop：頁首底線加「最新消息／開發日誌／漫畫」分頁。文章頁有「回到開發日誌」與「較舊的一篇／較新的一篇」。products-zh desktop：頁首「產品」沒有目前位置標示。                                          |
| 狀態與回饋 | 9    | wish-form-sent-zh desktop：列出「已送出→團隊審核→公開並累積 +1」。wish-form-limited-zh：說明一小時三個上限，內容仍保留。wish-support-error-zh desktop：錯誤直接寫在該卡片內。admin-error-zh desktop：數量顯示「–」而非 0。 |
| 響應式     | 7.5  | 手機列表、雙欄頁尾與 FAQ 筆記本都重新排過（devlog-zh、home-wish-footer-zh、home-faq-zh mobile）。home-en mobile：標語在「at a tim」處被切斷，屬首屏溢出。                                                                  |
| 文案       | 8.5  | products-zh：「等車、選課、找活動、找路」具體。ghost-down-zh：「我們這邊出了點狀況，正在恢復」不外露系統用語。home-faq-en：連結註明「(Chinese)」。英文首屏的扭蛋對話框仍是中文。                                           |
| 無障礙     | 7.5  | wish-supported-zh desktop：按過的 +1 有勾號加實心底，不只靠顏色。menu-open-zh mobile：按鈕變成 ✕，列高充足。products-dark-zh 的黑字藍底按鈕對比不足；桌面招募印章與說明字偏小。                                            |
| 動畫與轉場 | 8    | motion-hero-zh（兩者）：有「跳過動畫」、「往下滑」與「1 / 5」。motion-products-zh desktop：有手繪進度線與當前章節底線。products-loading-zh 保留圖片位置。依靜態線索推估，未見實際轉場。                                    |

要保留的優點：

- 許願送出後的三步進度卡，把匿名、審核與日後如何找到願望都講清楚。
- 桌面許願池把表單放在看板旁，並提供搜尋、分類與排序。
- 文章區共用分頁、返回連結與「較舊／較新」用語，方向明確。
- 手機 FAQ 筆記本隨內容長高，五題完整可讀，仍保有手繪感。
- 動畫首頁提供跳過按鈕、章節數與進度線。
- 錯誤與空資料頁沿用扭蛋機插圖，並給出下一步。

最重要的五個問題（由嚴重到輕微）：

1. [響應式] [home-en] [mobile] 扭蛋機向右偏移並超出畫面，標語「Campus problems, solved one capsule at a time.」在右緣被切斷 —— 這是英文手機訪客看到的第一屏 —— 讓標語可換行，並限制首屏內容不超過視窗寬度。
2. [無障礙] [products-dark-zh] [兩者] 深色產品頁的「前往使用」是近黑字配飽和藍底 —— 頁面最重要的按鈕反而最難讀，也和其他深色頁的白字按鈕不同 —— 手寫感按鈕在深色外觀統一用白字。
3. [狀態與回饋] [devlog-dark-zh] [desktop] 列表中有四張卡的封面只剩深藍空塊，看不出是載入中還是沒有圖片 —— 使用者會以為圖片壞了 —— 請先確認是否為圖片延遲載入；加上可辨識的載入樣式，逾時則換成品牌預設封面。
4. [字體排印] [devlog-post-nocover-zh、motion-join-zh] [desktop] 標題在「對／比」處拆詞，招募卡的粗體句尾常剩一兩個字 —— 打斷閱讀，也讓版面顯得粗糙 —— 放寬標題最大寬度，並為中文詞組控制斷行。
5. [導覽] [products-zh、tag-zh] [desktop] 產品頁的頁首沒有標示目前位置，標籤頁的三個分頁也都未選取 —— 從搜尋或連結進站的人不易定位 —— 產品頁補上目前頁底線，標籤頁提供返回來源列表的連結。

## 組 C

一句話總評：插畫風格鮮明、基本功能齊全，但深色 +1 按鈕疊字、錯誤訊息夾英文、FAQ 被切掉，加上導覽標示混亂，削弱了可信度。

| 項目       | 分數 | 證據（狀態 ID、尺寸、看到的事實）                                                                                                                                                                                          |
| ---------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 資訊層級   | 6.5  | home-en、home-dark-zh mobile：首屏只有扭蛋機，沒有一句話說明這是什麼 App，也沒有行動按鈕。wish-dark-zh desktop：兩行巨大標題加整列表單，願望約從 810 px 才開始。                                                           |
| 字體排印   | 6.5  | news-zh、devlog-zh mobile：卡片標題字重偏細，和摘要拉不開。devlog-post-zh mobile：中文引言使用斜體。news-post-zh mobile 的標題斷行則良好。                                                                                 |
| 色彩       | 6.5  | 品牌藍有辨識度，成功與錯誤色清楚（wish-form-sent-zh mobile）。not-found-zh、news-zh mobile：文字連結是偏青的藍，和主按鈕不同。wish-dark-zh desktop：+1 是突兀的純黑底。                                                    |
| 間距與版面 | 6.5  | wish-support-error-zh desktop：三欄卡片整齊。home-faq-en mobile：筆記本高度固定，第四題文字被切，第五題不見。about-milestones-zh mobile：時間軸線條直接壓過圓點。                                                          |
| 一致性     | 6    | about-milestones-zh mobile 的「去許願」是一般膠囊，home-join-zh mobile 的同名按鈕是手寫雲朵形。wish-en mobile 的「Drop a wish」是橢圓，中文版是雲朵形。漢堡圖示也有兩線與三線兩種。                                        |
| 資訊密度   | 6.5  | news-zh、devlog-zh mobile：每篇都是全寬大圖，約 1,430 px 才看到兩篇半。admin-published-zh mobile：每則願望的動作佔兩列。wish-support-error-zh desktop 一屏可見八則，表現較好。                                             |
| 導覽       | 5.5  | motion-join-zh desktop：「產品」「FAQ」「加入我們」同時有底線。menu-open-zh mobile：三項同時變藍，選單打開後按鈕仍是漢堡。頁尾沒有站內導覽。news-post-zh mobile 的上一篇跳到開發日誌文章。                                 |
| 狀態與回饋 | 5.5  | wish-form-limited-zh mobile：中文頁出現「you can post up to three wishes per hour」。wish-support-error-zh（兩者）：畫面上看不到任何失敗訊息。admin-error-zh mobile：讀取失敗卻顯示「待審核 0」。                          |
| 響應式     | 6.5  | wish-zh mobile：表單與卡片合理改為單欄。home-faq-en 與 motion-faq-en mobile：FAQ 內容被裁。products-loading-zh mobile：圖片位置收合，載入後版面會跳動。                                                                    |
| 文案       | 6.5  | wish-error-zh mobile：「願望都還在，稍後再試就好」親切。products-zh mobile：「共享同一套清楚、好用的設計語言」是團隊視角。ghost-down-zh mobile：「網站內容服務沒有回應」偏系統用語。中文頁的小標仍是 ABOUT US、MILESTONE。 |
| 無障礙     | 5    | motion-join-zh desktop：招募卡的職稱與內文是淺灰字配白底，很難讀。wish-dark-zh（兩者）：+1 出現重疊符號。wish-supported-zh mobile：已按狀態主要靠淺紫底色分辨。                                                            |
| 動畫與轉場 | 6.5  | wish-loading-zh mobile 有骨架卡，motion-join-zh desktop 有手繪進度線與「5 / 5」。menu-open-zh mobile 沒有關閉圖示或背景遮罩。products-loading-zh mobile 沒有圖片佔位。依靜態線索保守評分。                                 |

要保留的優點：

- 扭蛋機、膠帶與手繪邊框讓許願卡片有鮮明的校園個性。
- 許願表單欄位少，並在送出前說明匿名與審核規則。
- 已實現願望附上團隊回覆與日期，有助建立信任。
- 空資料頁多半有說明與下一步，例如 devlog-empty-zh 的「看里程碑」。
- 手機選單的列高充足，英文版並標示哪些內容只有中文。

最重要的五個問題（由嚴重到輕微）：

1. [狀態與回饋] [wish-form-limited-zh、wish-support-error-zh] [兩者] 中文頁直接顯示英文的次數限制訊息，+1 失敗則在畫面上沒有說明 —— 使用者不知道發生什麼事，也不知道何時再試 —— 訊息依語言改寫並附下一步，+1 錯誤直接顯示在該卡片內。
2. [無障礙] [wish-dark-zh] [兩者] 深色外觀的 +1 按鈕疊出兩個加號，底色又是純黑 —— 這是許願池最常用的操作，看起來像壞掉 —— 移除重複符號，改用與深色卡片同系的底色與邊框。
3. [響應式] [home-faq-en、motion-faq-en] [mobile] FAQ 筆記本高度固定，第四題被切，第五題看不到 —— 回報問題的入口因此消失 —— 讓筆記本隨內容長高，不裁切文字。
4. [無障礙] [motion-join-zh、home-join-zh] [兩者] 截止職缺的職稱與內文以淺灰字放在白底上 —— 想了解下學期職務的同學讀不清楚 —— 維持正常文字對比，只用印章表達「已截止」。
5. [導覽] [motion-join-zh、menu-open-zh] [兩者] 三個導覽項目同時標示為目前位置，選單打開後也沒有關閉圖示 —— 使用者無法判斷自己在哪裡或如何關閉選單 —— 一次只標示一個章節，並把漢堡圖示切換為 ✕。

```json
{
	"A": {
		"scores": {
			"資訊層級": 9,
			"字體排印": 9,
			"色彩": 8.5,
			"間距與版面": 8.5,
			"一致性": 8.5,
			"資訊密度": 8.5,
			"導覽": 8.5,
			"狀態與回饋": 7,
			"響應式": 8.5,
			"文案": 9,
			"無障礙": 7,
			"動畫與轉場": 7.5
		},
		"issues": [
			"[無障礙] [linear-home、raycast-home] [兩者] 深色底上的次要文字與導覽字偏暗，應提高亮度",
			"[間距與版面] [raycast-home] [兩者] 公告卡到下一段之間空白過長，容易誤以為頁面已結束",
			"[響應式] [linear-home] [mobile] 產品介面圖縮小後圖內文字難以閱讀，宜改用局部放大圖",
			"[響應式] [canny-roadmap] [mobile] 看板一次只完整顯示一欄，不易比較各狀態",
			"[字體排印] [linear-changelog] [mobile] 連結箭頭單獨換行"
		]
	},
	"B": {
		"scores": {
			"資訊層級": 8.5,
			"字體排印": 8,
			"色彩": 8,
			"間距與版面": 8,
			"一致性": 8.5,
			"資訊密度": 8.5,
			"導覽": 8.5,
			"狀態與回饋": 9,
			"響應式": 7.5,
			"文案": 8.5,
			"無障礙": 7.5,
			"動畫與轉場": 8
		},
		"issues": [
			"[響應式] [home-en] [mobile] 扭蛋機偏右超出畫面，英文標語在右緣被切斷",
			"[無障礙] [products-dark-zh] [兩者] 「前往使用」為近黑字配飽和藍底，對比不足",
			"[狀態與回饋] [devlog-dark-zh] [desktop] 四張卡的封面只剩深藍空塊，看不出是載入中或缺圖",
			"[字體排印] [devlog-post-nocover-zh、motion-join-zh] [desktop] 中文標題拆詞、招募卡句尾出現孤字",
			"[導覽] [products-zh、tag-zh] [desktop] 產品頁與標籤頁沒有標示目前位置"
		]
	},
	"C": {
		"scores": {
			"資訊層級": 6.5,
			"字體排印": 6.5,
			"色彩": 6.5,
			"間距與版面": 6.5,
			"一致性": 6,
			"資訊密度": 6.5,
			"導覽": 5.5,
			"狀態與回饋": 5.5,
			"響應式": 6.5,
			"文案": 6.5,
			"無障礙": 5,
			"動畫與轉場": 6.5
		},
		"issues": [
			"[狀態與回饋] [wish-form-limited-zh、wish-support-error-zh] [兩者] 中文頁顯示英文限制訊息，+1 失敗時畫面上沒有說明",
			"[無障礙] [wish-dark-zh] [兩者] 深色 +1 按鈕疊出兩個加號且為純黑底",
			"[響應式] [home-faq-en、motion-faq-en] [mobile] FAQ 筆記本高度固定，第四題被切、第五題看不到",
			"[無障礙] [motion-join-zh、home-join-zh] [兩者] 截止職缺以淺灰字放在白底上，難以閱讀",
			"[導覽] [motion-join-zh、menu-open-zh] [兩者] 三個項目同時標示為目前位置，選單打開後沒有關閉圖示"
		]
	}
}
```

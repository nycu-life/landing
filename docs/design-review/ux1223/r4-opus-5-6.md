# r4 blind review: Claude Opus 5.6 (effort high)

- Date: 2026-12-24
- Build: `aacc53a`
- Reviewer: claude-proxy `claude-opus-5-6`, effort high, fresh thread, no other context
- Mapping (revealed after the review): A = reference, B = new, C = before

| Set       | Mean of 12 scores |
| --------- | ----------------: |
| reference |              8.42 |
| new       |              8.29 |
| before    |              6.17 |

Raw reviewer output, unedited apart from Markdown table formatting.

---

## 組 A

一句話總評：三個成熟產品的參考組，層級、排版與克制的配色都很強；弱點是深色頁的次要文字偏暗、首頁留白過大，而且看得到的互動狀態很少。

| 項目       | 分數 | 證據（狀態 ID、尺寸、看到的事實）                                                                                                                                 |
| ---------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 資訊層級   | 9    | linear-home desktop：一句大標說明用途，下方是白底「Get started」與次要「Contact sales」，再接產品畫面。raycast-home mobile 首屏沒有下載按鈕，只剩公告卡，略扣分。 |
| 字體排印   | 9    | linear-changelog desktop：文章標題、小節標題、內文三級分明，內文欄寬約 620 px，行高舒適。mobile 的「Watch the Orbit keynote…」連結箭頭單獨掉到下一行。            |
| 色彩       | 8.5  | raycast-home desktop 以黑底加紅色光暈建立識別；canny-roadmap desktop 用綠、藍、紫圓點搭配欄名區分進度。linear-home 下半部的整合圖示幾乎融入黑底。                 |
| 間距與版面 | 8.5  | canny-roadmap desktop 三欄等寬、對齊清楚；raycast-blog desktop 為穩定的三欄格線。raycast-home desktop 公告卡到下一段之間約有 450 px 全黑空白。                    |
| 一致性     | 8.5  | raycast-home 與 raycast-blog 共用同一條浮動導覽、圓角與深色卡片；linear-home 與 linear-changelog 的按鈕與字體一致。三個品牌各自評估，不要求彼此相同。             |
| 資訊密度   | 8.5  | canny-roadmap desktop 一屏放進 3 個看板、13 則需求與票數；raycast-blog desktop 一屏約可掃到 7 篇。兩個首頁則偏鬆。                                                |
| 導覽       | 8.5  | linear-changelog desktop 有分類、搜尋與訂閱鈴鐺，目前分類以亮字標示；canny-roadmap mobile 以下拉選單加左右箭頭切換欄位。                                          |
| 狀態與回饋 | 7.5  | canny-roadmap mobile 的「上一欄」箭頭明確呈現停用；看板有篩選、票數與欄位計數。沒有載入、錯誤或投票後的截圖，保守給分。                                           |
| 響應式     | 8.5  | canny-roadmap mobile 改為可橫向瀏覽的欄位，並露出下一欄；linear-home mobile 把產品圖裁成可讀的局部。raycast-home mobile 的產品畫面字很小。                        |
| 文案       | 9    | linear-home「Where your teams plan, build, and review software」一句講清用途；raycast-blog 的標題與摘要具體簡短。                                                 |
| 無障礙     | 7.5  | canny-roadmap desktop 的狀態同時有圓點與文字。linear-home desktop 的灰色導覽、「POWERING MORE THAN…」與 raycast-home 的深灰副句對比偏弱。                         |
| 動畫與轉場 | 8    | raycast-home 兩種尺寸都看得到公告卡的光線進度與放大中的 Dock 圖示；canny 有欄位切換鈕。僅有靜態線索，沒有轉場過程。                                               |

要保留的優點：

- linear-changelog desktop：左側日期時間軸搭配窄欄內文，長篇更新仍好掃讀。
- canny-roadmap：投票框、標題、看板名稱固定排列，票數一眼可比。
- canny-roadmap mobile：露出下一欄並附左右箭頭，橫向內容不會被忽略。
- raycast-blog desktop：一篇主打文章加緊湊的三欄卡片，新舊主次清楚。
- linear-home：直接用真實產品畫面說明功能，沒有多餘裝飾。

最重要的五個問題（由嚴重到輕微）：

1. [無障礙] [linear-home] [兩者] 灰色小字、產品示意圖下緣與整合圖示在黑底上很暗 —— 次要資訊不易辨識，低視力使用者更吃力 —— 提高次要文字與圖示亮度，淡出效果避開有意義的文字。
2. [資訊層級] [raycast-home] [mobile] 首屏只有標語與公告卡，桌面版的下載按鈕消失且沒有替代行動 —— 手機訪客不知道下一步 —— 補上「傳送下載連結」或 iOS 版入口。
3. [資訊密度] [raycast-home] [desktop] 公告卡與產品示範之間有大片全黑空白 —— 第一屏看不到產品本身 —— 縮短間距，讓示範畫面提早露出。
4. [響應式] [raycast-home] [mobile] 剪貼簿示範幾乎是整個桌面視窗縮小，欄位文字很小 —— 看得到樣子但讀不到內容 —— 改用手機專用的局部裁切。
5. [間距與版面] [linear-changelog] [mobile] 分類列到第一篇文章之間留白很大，連結箭頭又單獨換行 —— 延後內容出現，也顯得不夠精緻 —— 收緊頁首並讓箭頭與最後一字同行。

## 組 B

一句話總評：扭蛋機、貼紙按鈕與藍色系已貫穿官網與許願池，送出後與錯誤回饋尤其完整；最大的缺口是英文桌面版許願流程說明被截斷。

| 項目       | 分數 | 證據（狀態 ID、尺寸、看到的事實）                                                                                                                                  |
| ---------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 資訊層級   | 8.5  | motion-hero-zh mobile：扭蛋機下方直接寫「陽明交大學生做的校園 App：等校車、選課、找活動、查地圖」，頁首有「下載」與「許願池」。首屏主體本身沒有主要行動按鈕。      |
| 字體排印   | 8    | wish-en desktop 的大標、區塊標題、卡片標題層次清楚。home-join-zh mobile 的「使用者體驗設計／師」與 wish-fulfilled-zh mobile 的「你。」留下孤字。                   |
| 色彩       | 8.5  | wish-form-sent-zh 用綠框與勾號表示成功，wish-form-error-zh 用紅框與淡紅底。wish-fulfilled-dark-en desktop 深色層次成立。首屏中文氣泡的粉紅字偏淡。                 |
| 間距與版面 | 7.5  | wish-zh desktop 左側表單、右側雙欄願望，善用 1440 寬度。但 wish-en 與 wish-fulfilled-dark-en desktop 左欄在第 2 步的「it」處被切掉，第 3 步不見。                  |
| 一致性     | 8.5  | products-zh、not-found-zh、ghost-down-zh、wish-zh mobile 都用同款手繪藍色按鈕。許願池管理改用一般圓角按鈕，install 頁也是實心方塊按鈕，語彙稍有落差。              |
| 資訊密度   | 8    | devlog-zh mobile 首篇用大卡，其餘改為左圖右文，一屏能看到多篇；wish-zh mobile 收合表單後，首屏就能看到看板分頁與篩選。products-zh mobile 一張產品卡就接近一屏高。  |
| 導覽       | 8.5  | devlog-zh mobile 有「最新消息／開發日誌／漫畫」分頁並標示目前位置；頁尾有完整網站導覽；選單展開後變成 X。menu-open-zh mobile 沒有標示目前頁面。                    |
| 狀態與回饋 | 9    | wish-form-sent-zh 兩種尺寸都列出「已送出 → 團隊審核 → 公開並累積 +1」；wish-form-limited-zh 說明內容仍保留；wish-support-error-zh 的錯誤就顯示在該張卡片內。       |
| 響應式     | 8    | home-faq-en mobile 的筆記本會隨內容長高，五題完整可見；home-join mobile 改為雙欄精簡職務卡。分類列在 wish-zh mobile 右緣只露出一小段，提示稍弱。                   |
| 文案       | 8.5  | wish-form-limited-zh：「一小時最多許 3 個願望。內容還留在這裡，晚一點再送出就好。」具體又安心。motion-hero-dark-en mobile 的扭蛋仍有「未達門檻」「畢業學分」中文。 |
| 無障礙     | 8    | wish-supported-zh 同時用勾號、實心底色與數字變化表示已 +1；mobile 的 +1 按鈕約 75 × 43 px。首屏粉紅字與 admin-pending-dark-zh mobile 的選中分頁對比不足。          |
| 動畫與轉場 | 8.5  | motion-hero-zh mobile 有「跳過動畫」、「1 / 5」與「往下滑」；各章頁首下方有進度線；wish-loading-zh 有骨架。只能依靜態線索評估。                                    |

要保留的優點：

- wish-form-sent：送出後把表單換成引用原願望的三步進度，並提供「再許一個」。
- wish-support-error-zh：錯誤緊貼剛按下的 +1，不必尋找訊息。
- 首頁動畫版的「跳過動畫」、章節計數與進度線，讓長捲動故事有退路。
- 產品章節用 NYCU BUS、NYCozU、NYCU EVENTS、NYCU MAPS 具名分頁，不必靠箭頭猜內容。
- not-found-zh：扭蛋機插圖搭配首頁、產品、消息、日誌、許願池與英文首頁出口。
- devlog-zh mobile：首篇大卡、其餘橫向小卡，主次與密度平衡得好。

最重要的五個問題（由嚴重到輕微）：

1. [間距與版面] [wish-en、wish-fulfilled-dark-en] [desktop] 左欄「After you make a wish」在第 2 步的「it」處被切斷，第 3 步完全看不到（wish-en 約 y=1060；wish-fulfilled-dark-en 約 y=875）—— 英文使用者讀不到團隊會回覆並移到 Fulfilled，看起來也像壞掉 —— 取消左欄固定高度裁切，或讓說明移出黏附區並自然撐高。
2. [文案] [motion-hero-dark-en、home-join-dark-en] [兩者] 英文扭蛋機仍有「未達門檻」「畢業學分」，許願池插圖的紙條與「下一個產品由你決定」貼紙也是中文 —— 不懂中文的學生看不懂主視覺的笑點與邀請 —— 補齊英文版插圖文字，或改成圖像符號。
3. [無障礙] [motion-hero-zh、home-zh] [兩者] 「看不完的公告信」「選不上的通識課」「消失的公車」是半透明粉紅字配白底，明顯比英文版的深紅字淡 —— 這些字說明產品要解決的問題，卻不夠清楚 —— 中文版改用與英文版相同的深紅。
4. [無障礙] [admin-pending-dark-zh] [mobile] 選中的「待審核」分頁底色比外框更暗，主要靠淡紫字區分 —— 管理員不易一眼確認所在清單 —— 改用較亮的選中底色，或加外框與底線。
5. [資訊密度] [home-join-zh、home-join-dark-en] [mobile] 六張職務卡只有組別與職稱，要另按「看職務內容」才知道工作內容，部分職稱又斷成孤字 —— 佔去大半屏卻沒有幫助判斷 —— 每張補一句職責，或改成更緊湊的清單。

## 組 C

一句話總評：品牌插圖與卡片風格鮮明，基本流程也可用；但手機 FAQ 被裁切、+1 失敗沒有回應、英文系統訊息外露，加上導覽標示錯亂，摩擦明顯較多。

| 項目       | 分數 | 證據（狀態 ID、尺寸、看到的事實）                                                                                                                                       |
| ---------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 資訊層級   | 6.5  | home-zh desktop 首屏只有扭蛋機、品牌名與「debug your problems」，沒有一句話說明這是校園 App，也沒有下載入口；要捲到關於段落才明白。                                     |
| 字體排印   | 6.5  | devlog-post-nocover-zh desktop 標題斷成「對／比、焦點…」；home-wish-footer-zh desktop 斷成「NYCU 的／LIFE」。install-dark-en desktop 標題用細字，與其他頁粗標題不一致。 |
| 色彩       | 7    | 藍色識別明確，深色頁大致成立。admin-pending-zh 的按鈕是較亮的正藍，許願池貼紙按鈕是偏紫的藍；home-join-dark-en desktop 的藍色「JOIN THE TEAM」在深紫底上很暗。          |
| 間距與版面 | 6.5  | wish-zh desktop 三欄願望排列整齊。home-faq-en mobile 的筆記本高度固定，第 4 題在卡片底部被切掉；home-products-zh desktop 的輪播圓點疊在手機畫面的底部導覽上。           |
| 一致性     | 6.5  | products-loading-zh mobile 與 devlog-empty-zh desktop 用平面膠囊按鈕，首頁與許願池用手繪貼紙按鈕；wish-form-sent-en desktop 的送出鈕又是規則橢圓，與中文版不同。        |
| 資訊密度   | 7    | wish-supported-zh desktop 三欄一次看到 7 則願望，效率不錯。wish-zh desktop 的兩行大標與橫式表單把願望推到約 780 px 以下；admin-pending-zh mobile 每則要三排操作與資料。 |
| 導覽       | 5.5  | home-zh desktop 同時把「產品、FAQ、加入我們」標成目前位置；menu-open-zh mobile 也同時三項變藍，且開啟後仍是漢堡圖示。頁尾沒有網站導覽。                                 |
| 狀態與回饋 | 5    | wish-support-error-zh 兩種尺寸的可見畫面都沒有任何失敗訊息，數字仍是 42。admin-error-zh mobile 讀取失敗時計數卻顯示「0」。送出成功則有清楚的綠色提示。                  |
| 響應式     | 6    | wish-form-limited-zh mobile 的表單重排合理。home-faq-en mobile 的 FAQ 內容被裁；招募卡改為橫向滑動，第二張被切在畫面邊緣，沒有張數或箭頭。                              |
| 文案       | 5.5  | wish-form-limited-zh 兩種尺寸在中文介面出現小寫的「you can post up to three wishes per hour」。中文首頁眉標仍寫「ABOUT US」「JOIN THE TEAM」。                          |
| 無障礙     | 5.5  | home-join-zh desktop 的截止職務卡把小字內文淡化成淺灰，幾乎讀不到。wish-supported-zh desktop 的 +1 後只換成淡紫底，沒有勾號或文字。                                     |
| 動畫與轉場 | 6.5  | wish-loading-zh desktop 有卡片骨架，表單細節可展開收合。但選單按鈕開啟後不變，products-loading-zh mobile 沒有圖片佔位，載入後版面可能跳動；僅依靜態線索評估。           |

要保留的優點：

- wish-zh desktop：三欄便利貼式願望牆，善用寬度且容易比較。
- wish-form-filled-zh desktop：願望、分類與送出排在同一列，填寫路徑很短。
- 扭蛋機、筆記本 FAQ 與膠帶卡片，讓首頁有鮮明的學生團隊個性。
- wish-form-error-zh：紅框、驚嘆號與「至少 4 個字」一起出現，修正方式清楚。
- admin-pending-zh desktop：分頁、篩選、搜尋與主要操作的位置穩定，審核容易掃讀。

最重要的五個問題（由嚴重到輕微）：

1. [狀態與回饋] [wish-support-error-zh] [兩者] +1 失敗後，畫面沒有錯誤訊息，按鈕與數字也看不出變化 —— 使用者會以為沒按到而反覆點擊，或誤以為成功 —— 在該張卡片的 +1 旁顯示失敗原因與重試方式。
2. [響應式] [home-faq-en] [mobile] 筆記本高度固定，第 4 題下半部被切掉，第 5 題完全看不到 —— 使用者會漏掉問題，也不知道下面還有內容 —— 讓筆記本隨展開內容長高，不在卡片內裁切。
3. [文案] [wish-form-limited-zh] [兩者] 中文介面直接顯示英文後端訊息「you can post up to three wishes per hour」 —— 語言突兀，也沒說內容是否保留、何時能再送 —— 依錯誤類型顯示中英對應文案，並說明下一步。
4. [導覽] [home-zh、menu-open-zh] [兩者] 產品、FAQ、加入我們同時標為目前位置，選單開啟後圖示也不變 —— 目前位置的標示失去意義 —— 依捲動章節只標示一項，並在開啟時改成關閉圖示。
5. [無障礙] [home-join-zh、home-faq-en] [兩者] 已截止的職務卡整張淡化，小字內文與職稱對比很低 —— 想先了解職務、下學期再報名的人難以閱讀 —— 保留正常文字對比，只用「已截止」標籤表達狀態。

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
			"狀態與回饋": 7.5,
			"響應式": 8.5,
			"文案": 9,
			"無障礙": 7.5,
			"動畫與轉場": 8
		},
		"issues": [
			"[無障礙] linear-home 兩者：灰色小字、示意圖下緣與整合圖示在黑底上對比偏弱",
			"[資訊層級] raycast-home mobile：首屏沒有下載或替代行動按鈕",
			"[資訊密度] raycast-home desktop：公告卡與產品示範之間留白過大",
			"[響應式] raycast-home mobile：桌面視窗示範縮小後文字難讀",
			"[間距與版面] linear-changelog mobile：頁首留白過大，連結箭頭單獨換行"
		]
	},
	"B": {
		"scores": {
			"資訊層級": 8.5,
			"字體排印": 8,
			"色彩": 8.5,
			"間距與版面": 7.5,
			"一致性": 8.5,
			"資訊密度": 8,
			"導覽": 8.5,
			"狀態與回饋": 9,
			"響應式": 8,
			"文案": 8.5,
			"無障礙": 8,
			"動畫與轉場": 8.5
		},
		"issues": [
			"[間距與版面] wish-en、wish-fulfilled-dark-en desktop：左欄流程說明在第 2 步被切斷，第 3 步看不到",
			"[文案] motion-hero-dark-en、home-join-dark-en 兩者：英文版插圖仍有中文扭蛋、紙條與貼紙文字",
			"[無障礙] motion-hero-zh、home-zh 兩者：扭蛋機中文氣泡的半透明粉紅字對比偏弱",
			"[無障礙] admin-pending-dark-zh mobile：深色選中分頁比外框更暗，目前清單不明顯",
			"[資訊密度] home-join-zh、home-join-dark-en mobile：職務卡只有組別與職稱，佔空間但資訊不足"
		]
	},
	"C": {
		"scores": {
			"資訊層級": 6.5,
			"字體排印": 6.5,
			"色彩": 7,
			"間距與版面": 6.5,
			"一致性": 6.5,
			"資訊密度": 7,
			"導覽": 5.5,
			"狀態與回饋": 5,
			"響應式": 6,
			"文案": 5.5,
			"無障礙": 5.5,
			"動畫與轉場": 6.5
		},
		"issues": [
			"[狀態與回饋] wish-support-error-zh 兩者：+1 失敗後畫面沒有任何錯誤訊息",
			"[響應式] home-faq-en mobile：FAQ 筆記本高度固定，第 4 題被切掉、第 5 題看不到",
			"[文案] wish-form-limited-zh 兩者：中文介面外露英文後端訊息",
			"[導覽] home-zh、menu-open-zh 兩者：三個項目同時標為目前位置，選單開啟後圖示不變",
			"[無障礙] home-join-zh、home-faq-en 兩者：截止職務卡整張淡化，小字內文難以閱讀"
		]
	}
}
```

# r1 blind review: Claude Opus 5.6 (effort high)

- Date: 2026-12-24
- Build: `8e10eaa`
- Reviewer: claude-proxy `claude-opus-5-6`, effort high, fresh thread, no other context
- Mapping (revealed after the review): A = new, B = reference, C = before

| Set       | Mean of 12 scores |
| --------- | ----------------: |
| new       |              7.96 |
| reference |              8.33 |
| before    |              6.54 |

Raw reviewer output, unedited apart from Markdown table formatting.

---

## 組 A

一句話總評：品牌語彙鮮明，許願池從填寫、審核到回覆的流程完整，內容頁也有清楚的次導覽。主要短板在首頁：手機英文 FAQ 被裁切，招募卡過淡，章節之間留白偏多。

| 項目       | 分數 | 證據（狀態 ID、尺寸、看到的事實）                                                                                                                                                                                                             |
| ---------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 資訊層級   | 8    | `motion-hero-zh` desktop：扭蛋機下方有「把校園裡的麻煩一顆一顆解掉。」與「往下滑」，頁首有「下載 App」，但首屏沒有直接說這是校園 App。`news-zh` desktop：最新一篇是橫幅大卡，其餘三欄，主次清楚。                                             |
| 字體排印   | 8    | `news-zh`、`devlog-zh` desktop：卡片標題粗體、日期與摘要較淡，容易掃讀。`news-zh` desktop 頭條斷成「座位即時空／位上線」，拆開「空位」。`home-faq-en` mobile 第四題的第二行字被切掉下半。                                                     |
| 色彩       | 8    | `wish-dark-zh` desktop：卡片、+1、分類在深色下都清楚；`wish-form-sent-zh` mobile 用綠色、`wish-form-error-zh` mobile 用紅色，語意明確。`home-products-dark-zh` mobile 的「JOIN THE TEAM」是深藍字壓在藍紫底上，偏暗。                         |
| 間距與版面 | 7.5  | `wish-zh` 系列 desktop：左側表單、右側雙欄看板，善用 1440 寬度。`home-zh` desktop：扭蛋機、關於、產品之間有大段空白；`home-faq-en` mobile 的筆記本上下也很空。                                                                                |
| 一致性     | 7.5  | 頁首、頁尾、空狀態扭蛋機在 `comics-empty-zh`、`not-found-zh`、`wish-empty-zh` desktop 一致。但首頁「前往使用」是手繪貼紙按鈕，`products-en` desktop 是一般膠囊；許願池偏紫的藍與內容頁的藍也不同。                                            |
| 資訊密度   | 8    | `news-zh` mobile：一張大卡加左圖右文的精簡列，1688 px 內看得到全部六篇。`admin-reply-zh` desktop：分類、時間、共鳴數、ID 排成一行，11 筆一頁看完。                                                                                            |
| 導覽       | 8    | `devlog-zh` desktop：最新消息／開發日誌／漫畫分頁有底線標示目前位置；`article-end-zh` desktop 寫明「較舊／較新的一篇」。但頁首選單在 `news-zh` desktop 沒有目前頁標示，`comics-empty-zh` 的分頁列少了「漫畫」。                               |
| 狀態與回饋 | 9    | `wish-form-sent-zh` mobile：有「已送出→團隊審核→公開並累積 +1」三步進度。`wish-support-error-zh` 兩尺寸：錯誤就在該卡 +1 下方。`wish-form-limited-zh` mobile：說明每小時上限，並保留內容。                                                    |
| 響應式     | 8    | `news-zh` 由桌面三欄改為手機橫式列；`wish-zh` 手機表單先收合成一欄輸入。`wish-card-open-zh` mobile 分類列可橫捲，最後一顆只露邊。`home-faq-en` mobile 的內容超出筆記本。                                                                      |
| 文案       | 8.5  | `wish-error-zh` desktop：「願望都還在，稍後再試就好」安撫得自然；`tag-zh` desktop 標題就是「產品更新」。`about-milestones-zh` desktop 仍有英文眉標「MILESTONE」，`ghost-down-zh` desktop 的「網站內容服務沒有回應」略偏系統口吻。             |
| 無障礙     | 7.5  | `wish-supported-zh` mobile：已 +1 同時有勾號與實心底色；+1 按鈕高約 44 px。`motion-join-zh` desktop 的已截止職缺內文是小號淺灰字，明顯難讀。                                                                                                  |
| 動畫與轉場 | 7.5  | 依靜態線索保守評估：`motion-hero-zh` desktop 有「跳過動畫」與 1/5，`motion-join-zh` desktop 有手繪進度線；`wish-loading-zh` desktop 有骨架卡；`menu-open-zh` mobile 的選單鈕變成 ×，背景壓暗。`products-loading-zh` mobile 的圖片區沒有占位。 |

要保留的優點：

- 許願成功卡（`wish-form-sent-zh`）的三步進度，把匿名、審核與之後如何找到願望說清楚。
- 許願池看板的搜尋、分類、排序與左側常駐表單，瀏覽和許願不必來回切換。
- 內容頁的「最新消息／開發日誌／漫畫」分頁、頭條大卡與手機精簡列。
- `install-dark-en` desktop 的 QR code，直接銜接桌面瀏覽與手機安裝。
- 扭蛋機插圖貫穿首頁、404、空狀態與許願入口。

最重要的五個問題（由嚴重到輕微）：

1. [響應式] [home-faq-en] [mobile] 筆記本內第四題「typhoon days update live?」下半行被切掉，下方看不到其他題目 —— 英文讀者讀不完問題，也不知道後面還有內容 —— 讓筆記本隨內容增高，或手機預設全部收合。
2. [無障礙] [motion-join-zh、home-join-dark-en] [desktop] 已截止職缺整張淡化，小號內文是淺灰字配白底 —— 想先了解下學期職缺的同學很難閱讀 —— 只靠印章與標籤表示截止，內文維持正常對比。
3. [間距與版面] [home-zh、home-faq-en] [兩者] 首頁靜態版的章節間有大段空白，FAQ 前後尤其明顯 —— 減少動態效果的使用者要滑很久才看到下一段資訊 —— 為靜態版另設較緊的章節高度與間距。
4. [動畫與轉場] [products-loading-zh] [兩者] 圖片載入中時，桌面卡片左側全白，手機則完全沒有圖片占位 —— 看起來像缺圖，手機載入後可能推動版面 —— 沿用 `news-loading-zh` 的灰底占位並固定比例。
5. [導覽] [news-zh、comics-empty-zh] [desktop] 頁首選單沒有標示目前頁，漫畫沒有集數時分頁列也少了「漫畫」 —— 使用者不易確認自己在哪一區 —— 頁首加上目前頁樣式，空集合頁仍保留並選取「漫畫」。

## 組 B

一句話總評：三個成熟產品站的排版、密度與產品展示都很精煉。弱點是深色頁次要文字偏暗、首屏留白大，而且截圖幾乎沒有涵蓋錯誤與表單狀態。

| 項目       | 分數 | 證據（狀態 ID、尺寸、看到的事實）                                                                                                                                       |
| ---------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 資訊層級   | 9    | `raycast-home` desktop：大標、一句說明、「Download for Mac」依序排列。`linear-home` desktop：標題、雙按鈕後立刻接產品畫面。                                             |
| 字體排印   | 9    | `linear-changelog` mobile：標題、內文、連結層級穩定，行長舒適；只有「what's new」後的箭頭單獨掉到下一行。                                                               |
| 色彩       | 8.5  | `raycast-blog` desktop：黑底配紅色主視覺，辨識度高；`canny-roadmap` desktop 以不同色點區分三個階段。`linear-home` desktop 大面積近黑，部分區塊邊界很弱。                |
| 間距與版面 | 8.5  | `raycast-blog` desktop：頭條加三欄卡片，格線整齊。`raycast-home` desktop 首屏公告卡到下一段之間空白很長。                                                               |
| 一致性     | 8.5  | `linear-home` 與 `linear-changelog` desktop 共用導覽、按鈕與字體；`raycast-home` 與 `raycast-blog` desktop 共用浮動導覽。各站依自身評估。                               |
| 資訊密度   | 8.5  | `canny-roadmap` desktop：一屏看到三個看板、13 項需求與票數。`linear-changelog` desktop 左側日期欄大半空白，密度較低。                                                   |
| 導覽       | 8.5  | `linear-changelog` desktop：分類中「Changelog」亮起，另有搜尋與通知。`canny-roadmap` desktop 標示目前的 Roadmap。`linear-changelog` mobile 分類列右端淡出，暗示可橫捲。 |
| 狀態與回饋 | 7    | `canny-roadmap` mobile：欄位切換的左箭頭呈停用狀態，票數與階段清楚。截圖沒有載入、錯誤、空資料或送出結果，因此保守給分。                                                |
| 響應式     | 8.5  | `canny-roadmap` mobile：三欄改為橫向欄位並附左右箭頭；`raycast-blog` mobile 改單欄。`raycast-home` mobile 沒有出現桌面版的下載按鈕。                                    |
| 文案       | 9    | `raycast-home` desktop：「Your shortcut to everything.」短而明確；`linear-home` desktop 直接說明 plan、build、review。                                                  |
| 無障礙     | 7    | `raycast-home` desktop：「One interface, everything you need.」是深灰字配黑底；`linear-home` desktop「POWERING MORE THAN 50,000 COMPANIES」又小又暗。                   |
| 動畫與轉場 | 8    | 依靜態線索：`raycast-home` desktop 公告卡上緣有光帶、工具列選中項放大並附標籤；`linear-home` desktop 有浮起的輸入視窗。無法確認實際動態，保守給分。                     |

要保留的優點：

- `linear-home`、`raycast-home` 直接用真實產品介面說明價值。
- `canny-roadmap` 把票數、標題、階段壓縮在小卡中，方便比較。
- `raycast-blog` 的頭條加規律卡片格線，日期與作者位置固定。
- `linear-changelog` 的分類、搜尋與日期軸適合持續查閱更新。

最重要的五個問題（由嚴重到輕微）：

1. [無障礙] [raycast-home、linear-home] [desktop] 次要標語與小標用深灰字配近黑底 —— 低亮度螢幕或低視力使用者容易漏讀 —— 提高次要文字亮度，並放大小標。
2. [響應式] [raycast-home] [mobile] 首屏只有標題、說明與公告卡，看不到桌面版的下載按鈕 —— 手機訪客沒有明確的主要行動 —— 提供 iOS 下載或「傳送到電腦」按鈕。
3. [間距與版面] [raycast-home] [兩者] 首屏公告卡與產品畫面之間有長段全黑空白 —— 延後看到產品證據 —— 縮短間距，讓產品畫面在首屏露出一角。
4. [資訊密度] [linear-changelog] [desktop] 日期欄與內文右側都留下大片空白，一屏只看到一篇更新的開頭 —— 查找舊更新要捲很久 —— 增加摘要清單或日期目錄。
5. [響應式] [canny-roadmap] [mobile] 浮動客服鈕壓在第二欄看板上，第二欄也只露出局部 —— 可能遮住捲到該處的卡片內容 —— 捲動時收起按鈕，或為它預留安全區。

## 組 C

一句話總評：品牌插畫與手繪表單有個性，基本流程可用。但深色 +1 按鈕字樣重疊，超限訊息直接顯示英文，+1 失敗在畫面上沒有說明，列表與導覽也較鬆散。

| 項目       | 分數 | 證據（狀態 ID、尺寸、看到的事實）                                                                                                                                                                        |
| ---------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 資訊層級   | 7    | `motion-hero-zh` desktop：首屏只有扭蛋機與「跳過動畫」，沒有標語，頁首也沒有下載入口。`wish-loading-zh` desktop：兩行巨大標題加整寬表單，把看板推到約 700 px 以下。                                      |
| 字體排印   | 7    | `news-zh`、`comics-zh` desktop：卡片標題用一般字重，和摘要的差距只靠大小。`install-zh` mobile 主標也偏細。`products-loading-zh` desktop 說明文最後只剩「言。」一行。                                     |
| 色彩       | 7    | `wish-form-sent-zh` desktop 的綠色成功條清楚。`wish-dark-zh` 兩尺寸：+1 變成純黑底，和深藍卡片不屬同一套。`news-zh` desktop 的連結又是另一種偏青的藍。                                                   |
| 間距與版面 | 7    | `wish-supported-zh` desktop 三欄看板整齊。`wish-dark-zh` desktop 標題右側大片空白；`install-zh` mobile 卡片上方也空出約 160 px。                                                                         |
| 一致性     | 6.5  | `wish-loading-zh` desktop 表單是鋸齒手繪框，`wish-dark-zh` desktop 與 `wish-form-error-zh` mobile 卻是圓角雙框。切角 +1、膠囊排序與一般圓角卡並存。                                                      |
| 資訊密度   | 6.5  | `news-zh` mobile：每篇都是整寬大圖卡，1688 px 內只完整看到三篇。`admin-published-zh` desktop：分類、標題、操作分三層，每筆較高。                                                                         |
| 導覽       | 6    | `news-zh`、`comics-zh` desktop：頁首沒有目前頁標示，也沒有內容分頁；頁首與頁尾都沒有漫畫入口。`article-end-zh` desktop：「上一篇」是招募消息、「下一篇」是漫畫集數，不同內容混在一起。                   |
| 狀態與回饋 | 6    | `wish-error-zh` desktop 有原因與「重新載入」。`wish-support-error-zh` 兩尺寸的可見畫面沒有任何失敗訊息。`admin-error-zh` desktop 讀取失敗卻顯示待審核「0」。                                             |
| 響應式     | 7    | `wish-form-error-zh` mobile：分類與送出並排，表單精簡。`home-faq-en` mobile 第四題被切掉下半行。`wish-dark-zh` mobile 卡片陰影幾乎貼到螢幕右緣。                                                         |
| 文案       | 6    | `wish-form-limited-zh` desktop：中文頁出現「you can post up to three wishes per hour」。`tag-zh` desktop 標籤頁標題仍是「開發日誌」。`products-loading-zh` desktop 的「共享同一套…設計語言」是團隊視角。 |
| 無障礙     | 6    | `wish-dark-zh` 兩尺寸：+1 內疊了第二個小「+」，字樣難辨。`wish-supported-zh` desktop：已 +1 主要靠淡紫底色區分，沒有勾號。`news-zh` desktop 摘要灰字偏淡。                                               |
| 動畫與轉場 | 6.5  | 依靜態線索保守評估：`motion-hero-zh` desktop 有跳過動畫與 1/5；`wish-loading-zh` desktop 有骨架卡。`menu-open-zh` mobile 展開後仍是三條線，背景也沒有壓暗；`products-loading-zh` desktop 圖片區全白。    |

要保留的優點：

- `wish-loading-zh` desktop 的鋸齒手繪表單框，很貼近許願紙條的品牌感。
- `wish-supported-zh` desktop 的三欄看板，桌面一屏可比較多個願望。
- `wish-form-sent-zh` desktop 的成功訊息就在表單內，並說明審核後才公開。
- `wish-error-zh` desktop 的錯誤說明語氣自然，並附重新載入。

最重要的五個問題（由嚴重到輕微）：

1. [狀態與回饋] [wish-support-error-zh] [兩者] +1 失敗後，卡片與可見畫面都沒有錯誤說明 —— 使用者會以為沒按到而反覆點擊 —— 在該卡 +1 旁顯示失敗原因與重試方式。
2. [無障礙] [wish-dark-zh] [兩者] 深色 +1 按鈕變成純黑底，「+1」中間還疊了一個小「+」 —— 這是許願池最常用的操作，看起來像壞掉 —— 移除重複字符，改用深色主題的邊框與底色。
3. [文案] [wish-form-limited-zh] [desktop] 中文介面直接顯示小寫英文「you can post up to three wishes per hour」 —— 系統訊息外露，也沒說內容是否保留 —— 改成中文，說明上限、何時再試與內容已保留。
4. [導覽] [article-end-zh、tag-zh、comics-zh] [desktop] 上下篇混合消息與漫畫，標籤頁標題寫成「開發日誌」，漫畫也沒有導覽入口 —— 讀者不知道自己在哪個集合，也難以連續閱讀 —— 上下篇限同一集合，標籤頁用標籤名，並加入內容分頁。
5. [響應式] [home-faq-en] [mobile] 筆記本內第四題的第二行被切掉，後續題目看不到 —— 英文使用者無法讀完 FAQ —— 讓筆記本高度隨內容增加，或預設收合答案。

```json
{
	"A": {
		"scores": {
			"資訊層級": 8,
			"字體排印": 8,
			"色彩": 8,
			"間距與版面": 7.5,
			"一致性": 7.5,
			"資訊密度": 8,
			"導覽": 8,
			"狀態與回饋": 9,
			"響應式": 8,
			"文案": 8.5,
			"無障礙": 7.5,
			"動畫與轉場": 7.5
		},
		"issues": [
			"[響應式] [home-faq-en] [mobile] FAQ 筆記本內第四題下半行被切掉，看不到後續題目；應讓高度隨內容增加或預設收合",
			"[無障礙] [motion-join-zh、home-join-dark-en] [desktop] 已截止職缺內文為小號淺灰字配白底，難以閱讀；應只靠印章與標籤表示截止",
			"[間距與版面] [home-zh、home-faq-en] [兩者] 首頁靜態版章節間空白過多；應為減少動態效果的版本設定較緊的間距",
			"[動畫與轉場] [products-loading-zh] [兩者] 產品圖片載入中沒有占位；應沿用最新消息的灰底占位並固定比例",
			"[導覽] [news-zh、comics-empty-zh] [desktop] 頁首沒有目前頁標示，漫畫空集合時分頁列少了漫畫；應補上目前位置"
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
			"響應式": 8.5,
			"文案": 9,
			"無障礙": 7,
			"動畫與轉場": 8
		},
		"issues": [
			"[無障礙] [raycast-home、linear-home] [desktop] 次要標語與小標為深灰字配近黑底，對比偏低；應提高亮度與字級",
			"[響應式] [raycast-home] [mobile] 首屏看不到下載按鈕，缺少主要行動；應提供 iOS 下載或傳送到電腦",
			"[間距與版面] [raycast-home] [兩者] 公告卡與產品畫面之間有長段全黑空白；應縮短間距",
			"[資訊密度] [linear-changelog] [desktop] 兩側留白大，一屏只見一篇更新開頭；應增加摘要清單或日期目錄",
			"[響應式] [canny-roadmap] [mobile] 浮動客服鈕壓在第二欄看板上；應預留安全區或在捲動時收起"
		]
	},
	"C": {
		"scores": {
			"資訊層級": 7,
			"字體排印": 7,
			"色彩": 7,
			"間距與版面": 7,
			"一致性": 6.5,
			"資訊密度": 6.5,
			"導覽": 6,
			"狀態與回饋": 6,
			"響應式": 7,
			"文案": 6,
			"無障礙": 6,
			"動畫與轉場": 6.5
		},
		"issues": [
			"[狀態與回饋] [wish-support-error-zh] [兩者] +1 失敗後可見畫面沒有錯誤說明；應在該卡 +1 旁顯示原因與重試方式",
			"[無障礙] [wish-dark-zh] [兩者] 深色 +1 按鈕為純黑底且疊了第二個加號，字樣難辨；應移除重複字符並改用深色主題樣式",
			"[文案] [wish-form-limited-zh] [desktop] 中文頁直接顯示英文系統訊息；應改為中文並說明何時再試與內容已保留",
			"[導覽] [article-end-zh、tag-zh、comics-zh] [desktop] 上下篇混合不同內容、標籤頁標題錯誤、漫畫沒有入口；應限同一集合並加入內容分頁",
			"[響應式] [home-faq-en] [mobile] FAQ 筆記本內第四題被切掉，看不到後續題目；應讓高度隨內容增加或預設收合"
		]
	}
}
```

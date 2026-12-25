# SHINE 作品集網站

這個資料夾就是整個網站，不需要安裝或編譯。作品資料在 `content/works.json`，網站文字與個人資料在 `content/site.json`，圖片在 `uploads/`。

## 上線（只需要一個免費的 GitHub 帳號）

1. 到 github.com 註冊帳號。
2. 新增一個公開的 repository，名稱填「你的帳號.github.io」。網站網址會是 https://你的帳號.github.io
3. 把這個資料夾裡的所有檔案放進去（或讓 Claude 幫你放）。
4. 到 repository 的 Settings → Pages，Source 選「Deploy from a branch」，Branch 選 main、資料夾選 / (root)，按 Save。

## 自己新增或修改作品

1. 打開 https://app.pagescms.org ，用 GitHub 帳號登入，選這個 repository。
2. 左邊選「作品」，在清單最下面按 Add item 新增，或展開某一件修改。
3. 填作品名稱、選分類、上傳作品頁圖片（會在分類頁依序往下排），按 Save。
4. 一兩分鐘後網站就會更新。

排序：每件作品有「排序」數字，數字越小排越前面。現有作品是 10、20、30……，想把新作品插在第 2 和第 3 件之間，就填 25。留空的作品會照清單順序排在最後。

首頁卡片：首頁的 7 張卡片是你的單元頁。要換圖或改名，到「網站文字與個人資料」的「作品分類」修改。

## 小提醒

- 每張圖建議寬 1600 像素、存成 JPG，大小在 1 MB 以內。
- 影片請放 YouTube 或 Vimeo。
- 分類如果要增加新的編號，除了在「作品分類」新增一項，也要在 `.pages.yml` 作品的「分類」選項加上同一個編號（這一步可以請 Claude 幫你改）。
